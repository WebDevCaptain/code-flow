import React, { useEffect, useRef, useState } from "react";
import { Container, Typography, Button } from "@mui/material";
import { useParams, useNavigate } from "react-router-dom";
import io, { Socket } from "socket.io-client";
import * as Y from "yjs";
import MonacoEditor from "react-monaco-editor";

const CollaborativeSession: React.FC = () => {
  const { id: snippetId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [ydoc] = useState(new Y.Doc());
  const ytext = ydoc.getText("content");
  const editorRef = useRef<any>(null);

  // Initialize Socket.IO connection on mount
  useEffect(() => {
    const token = localStorage.getItem("access_token");
    const s = io("http://localhost:3000", { query: { token } });
    setSocket(s);

    s.on("connect", () => {
      s.emit("joinSession", { snippetId });
    });

    s.on("sessionState", (data) => {
      const update = new Uint8Array(
        atob(data.update)
          .split("")
          .map((c) => c.charCodeAt(0)),
      );
      Y.applyUpdate(ydoc, update);
      if (editorRef.current) {
        editorRef.current.editor.setValue(ytext.toString());
      }
    });

    s.on("sessionUpdate", (data) => {
      const update = new Uint8Array(
        atob(data.update)
          .split("")
          .map((c) => c.charCodeAt(0)),
      );
      Y.applyUpdate(ydoc, update);
      if (editorRef.current) {
        editorRef.current.editor.setValue(ytext.toString());
      }
    });

    s.on("sessionEnded", () => {
      s.disconnect();
      navigate("/");
    });

    return () => {
      s.disconnect();
    };
  }, [snippetId, ydoc, ytext, navigate]);

  // Observe local changes and send updates
  useEffect(() => {
    const observer = (event: any) => {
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
    <Container>
      <Typography variant="h4" gutterBottom>
        Collaborative Editing
      </Typography>
      <MonacoEditor
        ref={editorRef}
        language="javascript"
        theme="vs-dark"
        value={ytext.toString()}
        options={{ automaticLayout: true }}
        onChange={(value) => {
          // local changes will automatically update Yjs doc if you bind it via Monaco's onChange.
          // For this demo, we assume Yjs is the source of truth.
        }}
        height="60vh"
      />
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
