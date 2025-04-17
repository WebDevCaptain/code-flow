import React, { useEffect, useRef, useState } from "react";
import {
  Container,
  Typography,
  Box,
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
import ExitToAppIcon from "@mui/icons-material/ExitToApp";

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
    const s = io(import.meta.env.VITE_API_URL, { query: { token } });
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
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Box
        sx={{
          mb: 3,
          px: 3,
          py: 2,
          borderRadius: 2,
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          color: "common.white",
          boxShadow: 4,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Typography variant="h4" sx={{ fontWeight: 600 }}>
          Collaborative Session
        </Typography>
      </Box>
      <Paper
        elevation={6}
        sx={{
          position: "relative",
          borderRadius: 3,
          overflow: "hidden",
          height: "70vh",
          mb: 2,
          backgroundColor: (theme) =>
            theme.palette.mode === "dark"
              ? "rgba(0,0,0,0.7)"
              : "rgba(255,255,255,0.8)",
          backdropFilter: "blur(12px)",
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
        <Box
          sx={{
            position: "absolute",
            top: 12,
            right: 12,
            display: "flex",
            gap: 1,
            backdropFilter: "blur(8px)",
            p: 1,
            borderRadius: 2,
            backgroundColor: (theme) =>
              theme.palette.mode === "dark"
                ? "rgba(50,50,50,0.6)"
                : "rgba(255,255,255,0.6)",
          }}
        >
          <Tooltip title="Format Code">
            <IconButton
              onClick={onFormatClick}
              sx={{
                color: (theme) => theme.palette.primary.contrastText,
                bgcolor: (theme) => theme.palette.primary.main,
                transition: "transform 0.2s",
                "&:hover": {
                  bgcolor: (theme) => theme.palette.primary.dark,
                  transform: "scale(1.1)",
                },
                boxShadow: 2,
              }}
            >
              <CodeIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="End Session">
            <IconButton
              onClick={() => socket?.emit("endSession", { snippetId })}
              sx={{
                color: (theme) => theme.palette.error.contrastText,
                bgcolor: (theme) => theme.palette.error.main,
                transition: "transform 0.2s",
                "&:hover": {
                  bgcolor: (theme) => theme.palette.error.dark,
                  transform: "scale(1.1)",
                },
                boxShadow: 2,
              }}
            >
              <ExitToAppIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Paper>
      {/* <Button
        variant="contained"
        color="secondary"
        onClick={() => socket?.emit("endSession", { snippetId })}
      >
        End Session
      </Button> */}
    </Container>
  );
};

export default CollaborativeSession;
