import React, { useState, useEffect, useRef } from "react";
import {
  Container,
  Grid,
  Typography,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Paper,
  IconButton,
  Tooltip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Badge,
  Avatar,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Stack,
  FormControlLabel,
  Switch,
} from "@mui/material";
import {
  Code as CodeIcon,
  PlayArrow as PlayArrowIcon,
  Delete as DeleteIcon,
  PersonAdd as PersonAddIcon,
  Close as CloseIcon,
  Public as PublicIcon,
  Lock as LockIcon,
  CallSplit as CallSplitIcon,
} from "@mui/icons-material";
import MonacoEditor, { OnMount } from "@monaco-editor/react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import * as Y from "yjs";
import io, { Socket } from "socket.io-client";
import prettier from "prettier";
import parser from "prettier/plugins/babel";
import estree from "prettier/plugins/estree";

import {
  fetchSnippet,
  updateSnippet,
  deleteSnippet,
  addCollaborator,
  removeCollaborator,
} from "../state/action-creators";
import bundle from "../bundler";
import api from "../api/api";
import { AppDispatch } from "../state/dispatch";
import { useTypedSelector } from "../hooks/use-typed-selector";
import { ProgrammingLanguage } from "../state/reducers/snippetReducer";
import {
  ClientToServerEvents,
  ServerToClientEvents,
} from "../types/socketEvents";

type IStandaloneCodeEditor = Parameters<OnMount>[0];

const UnifiedEditor: React.FC = () => {
  const { id: snippetId } = useParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const editorRef = useRef<IStandaloneCodeEditor | null>(null);

  // Redux state
  const currentSnippet = useTypedSelector((s) => s.snippet.currentSnippet);
  const currentUser = useTypedSelector((s) => s.auth.userId);

  // Local UI state
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState<"python" | "javascript">(
    "javascript",
  );
  const [execResult, setExecResult] = useState<string | null>(null);
  const [openExec, setOpenExec] = useState(false);
  const [collabUsername, setCollabUsername] = useState("");
  const [activeUsers, setActiveUsers] = useState<string[]>([]);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);

  // Yjs + Socket.IO refs
  const [socket, setSocket] = useState<Socket | null>(null);
  const [ydoc] = useState(new Y.Doc());
  const ytext = ydoc.getText("content");
  const isRemote = useRef(false);

  // 1) Fetch snippet metadata (title, language, collaborators)
  useEffect(() => {
    if (snippetId) dispatch(fetchSnippet(snippetId));
  }, [dispatch, snippetId]);

  // 2) Keep title & language in sync with Redux
  useEffect(() => {
    if (currentSnippet) {
      setTitle(currentSnippet.title);
      setLanguage(currentSnippet.language);
    }
  }, [currentSnippet]);

  // 3) Initialize Socket.IO & Yjs collab channel
  useEffect(() => {
    if (!snippetId) return;
    const token = localStorage.getItem("access_token");

    const s: Socket<ServerToClientEvents, ClientToServerEvents> = io(
      import.meta.env.VITE_API_URL,
      { query: { token } },
    );
    setSocket(s);

    s.on("connect", () => s.emit("joinSession", { snippetId }));

    s.on("activeUsers", (data) => setActiveUsers(data.activeUsers));

    s.once("sessionState", (data) => {
      setActiveUsers(data.activeUsers);
      const update = Uint8Array.from(atob(data.update), (c) => c.charCodeAt(0));
      Y.applyUpdate(ydoc, update);
      if (editorRef.current) {
        const sel = editorRef.current.getSelection();
        isRemote.current = true;
        editorRef.current.setValue(ytext.toString());
        if (sel) editorRef.current.setSelection(sel);
      }
    });

    s.on("sessionUpdate", (data) => {
      setActiveUsers(data.activeUsers);
      const update = Uint8Array.from(atob(data.update), (c) => c.charCodeAt(0));
      Y.applyUpdate(ydoc, update);
      if (editorRef.current) {
        const sel = editorRef.current.getSelection();
        isRemote.current = true;
        editorRef.current.setValue(ytext.toString());
        if (sel) editorRef.current.setSelection(sel);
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

  // 4) Broadcast local code changes over Yjs
  useEffect(() => {
    const observer = () => {
      const update = Y.encodeStateAsUpdate(ydoc);
      socket?.emit("edit", {
        snippetId,
        update: btoa(String.fromCharCode(...new Uint8Array(update))),
      });
    };
    ytext.observe(observer);
    return () => void ytext.unobserve(observer);
  }, [socket, snippetId, ydoc, ytext]);

  // 5) Monaco onMount: wire up local changes to Yjs
  const onMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    editor.getModel()?.updateOptions({ tabSize: 2 });

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () =>
      onFormatClick(),
    );

    editor.onDidChangeModelContent(() => {
      if (isRemote.current) {
        isRemote.current = false;
        return;
      }
      ydoc.transact(() => {
        ytext.delete(0, ytext.length);
        ytext.insert(0, editor.getValue());
      });
    });
  };

  // 6) Auto‑save title/language/collaborators only
  useEffect(() => {
    if (!snippetId) return;
    const timer = setTimeout(() => {
      dispatch(
        updateSnippet(snippetId, {
          title,
          language,
        }),
      );
    }, 1000);
    return () => clearTimeout(timer);
  }, [title, language, dispatch, snippetId]);

  const onFormatClick = async () => {
    if (language !== "javascript") return; // Prettier doesn't support formatting Python code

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
    } catch (err: unknown) {
      console.log("Error during prettier formatting", err);
      return;
    }

    formatted = formatted.replace(/\n$/, "");

    editorRef.current.setValue(formatted);
  };

  // 7) Execute code + capture console.log
  const handleExecute = async () => {
    // format first
    onFormatClick();

    // then run
    if (language === "python") {
      const res = await api.post(`/snippets/${snippetId}/execute`);
      setExecResult(res.data.result);
    } else {
      let log = "";
      const orig = console.log;
      console.log = (...args) => {
        log +=
          args
            .map((a) => (typeof a === "object" ? JSON.stringify(a) : a))
            .join(" ") + "\n";
        orig(...args);
      };
      try {
        const { code: bundled } = await bundle(editorRef.current.getValue());
        eval(bundled);
        setExecResult(log.trim());
      } catch (e: unknown) {
        if (e instanceof Error) {
          setExecResult(e.message);
        }
      }
      console.log = orig;
    }
    setOpenExec(true);
  };

  // 8) Delete snippet with MUI Dialog
  const handleConfirmDelete = () => {
    dispatch(deleteSnippet(snippetId!));
    navigate("/");
  };

  // 9) Collaborator add/remove
  const handleAdd = () => {
    if (collabUsername.trim()) {
      dispatch(addCollaborator(snippetId!, collabUsername.trim()));
      setCollabUsername("");
    }
  };
  const handleRemove = (username: string) => {
    dispatch(removeCollaborator(snippetId!, username));
  };

  const handleFork = async () => {
    if (!snippetId) return;
    try {
      const res = await api.post<{ _id: string }>(
        `/snippets/${snippetId}/fork`,
      );
      navigate(`/collaborate/${res.data._id}`);
    } catch (err) {
      console.error("Fork failed", err);
    }
  };

  const handleToggleVisibility = async () => {
    if (!snippetId || !currentSnippet) return;
    try {
      await api.patch(`/snippets/${snippetId}/change-visibility`, {
        isPublic: !currentSnippet.isPublic,
      });
      // refresh snippet metadata
      dispatch(fetchSnippet(snippetId));
    } catch (err) {
      console.error("Visibility toggle failed", err);
    }
  };

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* Header */}
      {/* <Typography variant="h4" fontWeight={600} mb={3}>
        {currentSnippet?.title ?? "Untitled Snippet"}
      </Typography> */}

      <Grid container spacing={3}>
        {/* Left Pane: Code Editor & Controls */}
        <Grid size={{ xs: 12, md: 9 }}>
          {/* Title & Language */}
          <Stack direction="row" spacing={2} mb={2}>
            <TextField
              label="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              fullWidth
            />
            <FormControl sx={{ width: 160 }}>
              <InputLabel>Language</InputLabel>
              <Select
                value={language}
                label="Language"
                onChange={(e) =>
                  setLanguage(e.target.value as ProgrammingLanguage)
                }
              >
                <MenuItem value="javascript">JavaScript</MenuItem>
                <MenuItem value="python">Python</MenuItem>
              </Select>
            </FormControl>
          </Stack>

          {/* Editor */}
          <Paper
            elevation={3}
            sx={{
              position: "relative",
              height: "75vh",
              overflow: "hidden",
              borderRadius: 2,
              "&:hover .editor-toolbar": { opacity: 1 },
            }}
          >
            <MonacoEditor
              onMount={onMount}
              value={undefined /* code comes via socket */}
              language={language}
              theme="vs-dark"
              height="100%"
              options={{
                automaticLayout: true,
                minimap: { enabled: false },
                fontSize: 16,
                wordWrap: "wordWrapColumn",
                wordWrapColumn: 80,
                wrappingIndent: "same",
              }}
            />

            {/* Floating Toolbar */}
            <Box
              className="editor-toolbar"
              sx={{
                position: "absolute",
                top: 8,
                right: 8,
                display: "flex",
                gap: 1,
                backgroundColor: (theme) => theme.palette.background.paper,
                p: 1,
                borderRadius: 1,
                boxShadow: 3,
                opacity: 0.1,
                transition: "opacity 0.3s ease-in-out",
              }}
            >
              {language !== "python" && (
                <Tooltip title="Format Code">
                  <IconButton onClick={onFormatClick} color="primary">
                    <CodeIcon />
                  </IconButton>
                </Tooltip>
              )}

              <Tooltip title="Execute">
                <IconButton onClick={handleExecute} color="secondary">
                  <PlayArrowIcon />
                </IconButton>
              </Tooltip>
              {currentSnippet?.ownerId === currentUser && (
                <Tooltip title="Delete Snippet">
                  <IconButton
                    onClick={() => setOpenDeleteDialog(true)}
                    color="error"
                  >
                    <DeleteIcon />
                  </IconButton>
                </Tooltip>
              )}
            </Box>
          </Paper>

          {/* Execution Result */}
          <Dialog
            open={openExec}
            onClose={() => setOpenExec(false)}
            fullWidth
            maxWidth="md"
          >
            <DialogTitle sx={{ textAlign: "center", color: "primary.main" }}>
              Execution Result - {currentSnippet?.title}
            </DialogTitle>
            <DialogContent>
              <Box
                component="pre"
                sx={{
                  whiteSpace: "pre-wrap",
                  fontFamily: "monospace",
                  bgcolor: "#f5f5f5",
                  p: 2,
                  borderRadius: 2,
                }}
              >
                {execResult}
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setOpenExec(false)}>Close</Button>
            </DialogActions>
          </Dialog>
        </Grid>

        {/* Right Pane: Presence & Collaborators */}
        <Grid size={{ xs: 12, md: 3 }}>
          <Paper elevation={3} sx={{ p: 2, borderRadius: 2 }}>
            <Stack direction="row" spacing={2} alignItems="center" mb={2}>
              {currentSnippet?.isPublic && (
                <Button
                  variant="outlined"
                  startIcon={<CallSplitIcon />}
                  onClick={handleFork}
                  sx={{ textTransform: "none" }}
                >
                  Fork
                </Button>
              )}
              <FormControlLabel
                control={
                  <Switch
                    checked={!!currentSnippet?.isPublic}
                    onChange={handleToggleVisibility}
                    color="primary"
                  />
                }
                label={
                  currentSnippet?.isPublic ? (
                    <Box sx={{ display: "flex", alignItems: "center" }}>
                      <PublicIcon fontSize="small" sx={{ mr: 0.5 }} />
                      Public
                    </Box>
                  ) : (
                    <Box sx={{ display: "flex", alignItems: "center" }}>
                      <LockIcon fontSize="small" sx={{ mr: 0.5 }} />
                      Private
                    </Box>
                  )
                }
                sx={{ ml: currentSnippet?.isPublic ? 0 : 1 }}
              />
            </Stack>

            <Typography variant="h6" mb={1}>
              Collaborators Online
            </Typography>

            <List dense>
              {activeUsers.map((uid) => (
                <ListItem
                  key={uid}
                  secondaryAction={
                    currentSnippet?.ownerId === currentUser && (
                      <IconButton
                        edge="end"
                        onClick={() =>
                          handleRemove(
                            currentSnippet?.collaborators?.find(
                              (c) => c._id === uid,
                            )?.username,
                          )
                        }
                      >
                        <CloseIcon />
                      </IconButton>
                    )
                  }
                >
                  <ListItemAvatar>
                    <Badge
                      overlap="circular"
                      anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                      variant="dot"
                      color="success"
                    >
                      <Avatar>
                        {currentSnippet?.collaborators
                          .find((c) => c._id === uid)
                          ?.username.charAt(0)
                          ?.toUpperCase()}
                      </Avatar>
                    </Badge>
                  </ListItemAvatar>
                  <ListItemText
                    primary={
                      currentSnippet?.collaborators?.find((c) => c._id === uid)
                        ?.username
                    }
                  />
                </ListItem>
              ))}
            </List>

            <Stack direction="row" spacing={1} mt={2}>
              <TextField
                label="Add collaborator"
                size="small"
                fullWidth
                value={collabUsername}
                onChange={(e) => setCollabUsername(e.target.value)}
              />
              <IconButton color="primary" onClick={handleAdd}>
                <PersonAddIcon />
              </IconButton>
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={openDeleteDialog}
        onClose={() => setOpenDeleteDialog(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Delete Snippet</DialogTitle>
        <DialogContent>
          Are you sure you want to permanently delete this snippet?
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
          <Button color="error" onClick={handleConfirmDelete}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default UnifiedEditor;
