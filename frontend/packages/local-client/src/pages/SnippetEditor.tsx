import React, { useState, useEffect, useRef } from "react";
import {
  Container,
  TextField,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  Grid,
  Paper,
  Stack,
  Box,
  Button,
  Tooltip,
  IconButton,
} from "@mui/material";
import SaveIcon from "@mui/icons-material/Save";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import CodeIcon from "@mui/icons-material/Code";
import DeleteIcon from "@mui/icons-material/Delete";
import MonacoEditor, { OnMount } from "@monaco-editor/react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import prettier from "prettier";
import parser from "prettier/plugins/babel";
import estree from "prettier/plugins/estree";

import bundle from "../bundler";

import CollaboratorDialog from "../components/CollaboratorsDialog";

import {
  createSnippet,
  updateSnippet,
  fetchSnippet,
  deleteSnippet,
} from "../state/action-creators";
import { RootState } from "../state/reducers";
import api from "../api/api";

const SnippetEditor: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const editorRef = useRef<any>(null);

  // Local state for form fields
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState<"python" | "javascript">(
    "javascript",
  );
  const [code, setCode] = useState("");
  const [execResult, setExecResult] = useState<string | null>(null);
  const [openExec, setOpenExec] = useState(false);
  const [collabDialogOpen, setCollabDialogOpen] = useState(false);

  // Get current snippet from Redux store
  const currentSnippet = useSelector(
    (state: RootState) => state.snippet.currentSnippet,
  );
  const currentUser = useSelector((state: RootState) => state.auth.userId);

  // When component mounts, if an id is present, fetch the snippet
  useEffect(() => {
    if (id) {
      dispatch<any>(fetchSnippet(id));
    }
  }, [dispatch, id]);

  // When the current snippet is fetched, update local state fields
  useEffect(() => {
    if (currentSnippet && id) {
      setTitle(currentSnippet.title);
      setLanguage(currentSnippet.language as "python" | "javascript");
      setCode(currentSnippet.content);
    }
  }, [currentSnippet, id]);

  // Manual save handler for new snippets.
  const handleSave = async () => {
    if (!id) {
      // Create a new snippet and then navigate away.
      await dispatch<any>(createSnippet({ title, content: code, language }));
      navigate("/");
    }
  };

  // Only auto-save for existing snippets.
  const autoSaveTimer = useRef<NodeJS.Timeout | null>(null);
  useEffect(() => {
    if (!id) return; // Do not auto-save if the snippet is new

    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(async () => {
      // For an existing snippet, always update.
      await dispatch<any>(
        updateSnippet(id, { title, content: code, language }),
      );
    }, 1000);

    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, [title, code, language, dispatch, id]);

  const handleExecute = async () => {
    onFormatClick();

    if (language === "python") {
      const response = await api.post(`/snippets/${id}/execute`);
      setExecResult(JSON.stringify(response.data.result, null, 2));
    } else {
      try {
        // Intercept console.log and capture its output
        let logOutput = "";
        const originalConsoleLog = console.log;
        console.log = (...args: any[]) => {
          args.forEach((arg: any) => {
            if (typeof arg === "object") {
              logOutput += JSON.stringify(arg) + "\n";
            } else {
              logOutput += arg + "\n";
            }
          });

          // logOutput += args.join(" ") + "\n";
          originalConsoleLog(...args);
        };

        const { code: result } = await bundle(code);
        eval(result);
        // Restore the original console.log
        console.log = originalConsoleLog;

        // If there was any console.log output, use it as the execution result;
        // otherwise, use the evaluated result.

        console.log({ logOutput });

        if (logOutput.trim().length > 0) {
          setExecResult(logOutput);
        } else {
          setExecResult(String(result));
        }
      } catch (err: any) {
        setExecResult(err.message);
      }
    }
    setOpenExec(true);
  };

  const handleDelete = async () => {
    // Prompt for confirmation before deletion
    if (window.confirm("Are you sure you want to delete this snippet?")) {
      await dispatch<any>(deleteSnippet(id as string));
      navigate("/"); // Redirect back to the snippet listing page
    }
  };

  const onEditorDidMount: OnMount = (monacoEditor, _monaco) => {
    editorRef.current = monacoEditor;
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

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h5" align="center" color="info.main" gutterBottom>
        {id ? "Edit Snippet" : "Create Snippet"}
      </Typography>

      {/* Row for Title and Language */}
      <Grid container spacing={2} alignItems="center" sx={{ mb: 2, mt: 2 }}>
        <Grid size={9}>
          <TextField
            label="Title"
            fullWidth
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Grid>
        <Grid size={3}>
          <FormControl fullWidth>
            <InputLabel>Language</InputLabel>
            <Select
              value={language}
              label="Language"
              onChange={(e) =>
                setLanguage(e.target.value as "python" | "javascript")
              }
            >
              <MenuItem value="python">Python</MenuItem>
              <MenuItem value="javascript">JavaScript</MenuItem>
            </Select>
          </FormControl>
        </Grid>
      </Grid>

      {/* Code Editor */}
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
          height="100%"
          value={code}
          onChange={(value) => setCode(value ?? "")}
          language={language}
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
            sx={{
              color: (theme) => theme.palette.primary.contrastText,
              bgcolor: (theme) => theme.palette.primary.main,
              transition: "transform 0.2s",
              "&:hover": {
                bgcolor: (theme) => theme.palette.primary.dark,
                transform: "scale(1.1)",
              },
              boxShadow: 2,
              position: "absolute",
              top: 10,
              right: 10,
            }}
          >
            <CodeIcon />
          </IconButton>
        </Tooltip>
      </Paper>

      {/* Action Button for Execution */}
      <Stack direction="row" spacing={2} justifyContent="center">
        {/* Only show save button for new snippets */}
        {!id && (
          <Button
            variant="contained"
            color="primary"
            startIcon={<SaveIcon />}
            onClick={handleSave}
          >
            Save Snippet
          </Button>
        )}

        <Button
          variant="contained"
          color="secondary"
          startIcon={<PlayArrowIcon />}
          onClick={handleExecute}
        >
          Execute
        </Button>

        {id &&
          currentSnippet &&
          currentUser &&
          // Check that the logged-in user is the owner
          currentSnippet.ownerId === currentUser && (
            <Button
              variant="contained"
              endIcon={<DeleteIcon />}
              color="error"
              onClick={handleDelete}
            >
              Delete Snippet
            </Button>
          )}

        {id && currentSnippet && (
          <Button
            variant="contained"
            color="primary"
            onClick={() => setCollabDialogOpen(true)}
          >
            Manage Collaborators
          </Button>
        )}
      </Stack>

      {/* Execution Result Dialog */}
      <Dialog
        open={openExec}
        onClose={() => setOpenExec(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle align="center" color="primary">
          Execution Result
        </DialogTitle>
        <DialogContent>
          <Box
            component="pre"
            sx={{
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
              fontFamily: "monospace",
              backgroundColor: "#f5f5f5",
              p: 2,
              borderRadius: 1,
            }}
          >
            {execResult
              ? execResult.replace(/\\n/g, "\n").replace(/^"|"$/g, "")
              : ""}
          </Box>
        </DialogContent>
      </Dialog>

      <CollaboratorDialog
        open={collabDialogOpen}
        onClose={() => setCollabDialogOpen(false)}
        snippetId={id as string}
        currentCollaborators={
          currentSnippet ? currentSnippet.collaborators : []
        }
      />
    </Container>
  );
};

export default SnippetEditor;
