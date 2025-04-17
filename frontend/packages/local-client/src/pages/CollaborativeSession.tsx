import React, { useEffect, useRef, useState } from "react";
import {
  Container,
  Typography,
  Button,
  IconButton,
  Tooltip,
  Paper,
} from "@mui/material";
import { useParams, useNavigate } from "react-router-dom";
import io, { Socket } from "socket.io-client";
import * as Y from "yjs";
import MonacoEditor, { OnMount } from "@monaco-editor/react";
import prettier from "prettier";
import parser from "prettier/plugins/babel";
import estree from "prettier/plugins/estree";

import CodeIcon from "@mui/icons-material/Code";

const CollaborativeSession: React.FC = () => {
  const { id: snippetId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [ydoc] = useState(new Y.Doc());
  const ytext = ydoc.getText("content");
  const editorRef = useRef<any>(null);

  // Flag to prevent infinite update loop
  const isRemoteUpdate = useRef(false);

  const onEditorDidMount: OnMount = (monacoEditor, _monaco) => {
    editorRef.current = monacoEditor;

    monacoEditor.onDidChangeModelContent(() => {
      // If this change was triggered by a remote update, skip sending an update back.
      if (isRemoteUpdate.current) {
        isRemoteUpdate.current = false;
        return;
      }
      // Local update: update Yjs doc with current editor value.
      ydoc.transact(() => {
        ytext.delete(0, ytext.length);
        ytext.insert(0, monacoEditor.getValue());
      });
    });

    monacoEditor.getModel()?.updateOptions({ tabSize: 2 });
  };

  const onFormatClick = async () => {
    const unformatted = editorRef.current.getValue();

    let formatted;

    try {
      formatted = await prettier.format(unformatted, {
        parser: "babel",
        plugins: [parser, estree],
        useTabs: false,
        semi: true,
        singleQuote: true,
      });
    } catch (err: any) {
      console.log("Error during prettier formatting", err);
      return;
    }

    formatted = formatted.replace(/\n$/, "");

    editorRef.current.setValue(formatted);
  };

  // Initialize Socket.IO connection on mount
  useEffect(() => {
    const token = localStorage.getItem("access_token");
    const s = io("http://localhost:3000", { query: { token } });
    setSocket(s);

    s.on("connect", () => {
      console.log("Connected to server ✅");
      s.emit("joinSession", { snippetId });
    });

    s.on("sessionState", (data) => {
      const update = new Uint8Array(
        atob(data.update)
          .split("")
          .map((c) => c.charCodeAt(0)),
      );
      Y.applyUpdate(ydoc, update);

      console.log("Received session state", ytext.toString());

      if (editorRef.current) {
        // Save current selection
        const currentSelection = editorRef.current.getSelection();
        isRemoteUpdate.current = true;
        // Update editor value
        editorRef.current.setValue(ytext.toString());
        // Restore selection if possible
        if (currentSelection) {
          editorRef.current.setSelection(currentSelection);
        }
      }
    });

    s.on("sessionUpdate", (data) => {
      const update = new Uint8Array(
        atob(data.update)
          .split("")
          .map((c) => c.charCodeAt(0)),
      );
      Y.applyUpdate(ydoc, update);

      console.log("Received session update", ytext.toString());

      if (editorRef.current) {
        const currentSelection = editorRef.current.getSelection();
        isRemoteUpdate.current = true;

        editorRef.current.setValue(ytext.toString());

        if (currentSelection) {
          editorRef.current.setSelection(currentSelection);
        }
      }
    });

    s.on("sessionEnded", () => {
      console.log("Session ended");
      s.disconnect();
      navigate("/");
    });

    return () => {
      console.log("Disconnected from server");
      s.disconnect();
    };
  }, [snippetId, ydoc, ytext, navigate]);

  // Observe local changes and send updates
  useEffect(() => {
    const observer = () => {
      const update = Y.encodeStateAsUpdate(ydoc);
      const updateBase64 = btoa(String.fromCharCode(...new Uint8Array(update)));
      socket?.emit("edit", { snippetId, update: updateBase64 });
    };
    ytext.observe(observer);

    return () => {
      ytext.unobserve(observer);
    };
  }, [socket, snippetId, ydoc, ytext]);

  return (
    <Container maxWidth="xl">
      <Typography variant="h4" gutterBottom>
        Collaborative Editing
      </Typography>
      <Paper
        elevation={3}
        sx={{
          position: "relative",
          borderRadius: 2,
          border: "1px solid #ccc",
          height: "70vh",
          mb: 3,
          overflow: "hidden",
        }}
      >
        <MonacoEditor
          onMount={onEditorDidMount}
          value={ytext.toString()}
          height="100%"
          language="javascript"
          theme="vs-dark"
          options={{
            wordWrap: "on",
            minimap: { enabled: false },
            folding: true,
            lineNumbersMinChars: 3,
            fontSize: 18,
            scrollBeyondLastLine: false,
            automaticLayout: true,
          }}
        />
        <Tooltip title="Format Code">
          <IconButton
            onClick={onFormatClick}
            color="primary"
            sx={{
              position: "absolute",
              top: 8,
              right: 8,
              bgcolor: "background.paper",
              boxShadow: 1,
              "&:hover": { bgcolor: "grey.100" },
              zIndex: 10,
            }}
          >
            <CodeIcon />
          </IconButton>
        </Tooltip>
      </Paper>
      <Button
        variant="contained"
        color="secondary"
        onClick={() => socket?.emit("endSession", { snippetId })}
      >
        End Session
      </Button>
    </Container>
  );
};

export default CollaborativeSession;
