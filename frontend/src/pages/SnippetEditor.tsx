import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import MonacoEditor, { OnMount } from "@monaco-editor/react";

import { useDispatch } from "react-redux";

import {
  Container,
  TextField,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Paper,
  Stack,
  Button,
  Tooltip,
  IconButton,
} from "@mui/material";
import SaveIcon from "@mui/icons-material/Save";
import CodeIcon from "@mui/icons-material/Code";
import DeleteIcon from "@mui/icons-material/Delete";

import prettier from "prettier";
import parser from "prettier/plugins/babel";
import estree from "prettier/plugins/estree";

import {
  createSnippet,
  updateSnippet,
  fetchSnippet,
  deleteSnippet,
} from "../state/action-creators";
import { AppDispatch } from "../state/dispatch";
import { useTypedSelector } from "../hooks/use-typed-selector";

type IStandaloneCodeEditor = Parameters<OnMount>[0];

const SnippetEditor: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();

  const editorRef = useRef<IStandaloneCodeEditor | null>(null);

  // Local state for form fields
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState<"python" | "javascript">(
    "javascript",
  );
  const [code, setCode] = useState("");

  // Get current snippet from Redux store
  const currentSnippet = useTypedSelector(
    (state) => state.snippet.currentSnippet,
  );
  const currentUser = useTypedSelector((state) => state.auth.userId);

  // When component mounts, if an id is present, fetch the snippet
  useEffect(() => {
    if (id) {
      dispatch(fetchSnippet(id));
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
      await dispatch(createSnippet({ title, content: code, language }));
      navigate("/");
    }
  };

  // Only auto-save for existing snippets.
  const autoSaveTimer = useRef<number | null>(null);
  useEffect(() => {
    if (!id) return; // Do not auto-save if the snippet is new

    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(async () => {
      // For an existing snippet, always update.
      await dispatch(updateSnippet(id, { title, content: code, language }));
    }, 1000);

    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, [title, code, language, dispatch, id]);

  const handleDelete = async () => {
    // Prompt for confirmation before deletion
    if (window.confirm("Are you sure you want to delete this snippet?")) {
      await dispatch(deleteSnippet(id as string));
      navigate("/"); // Redirect back to the snippet listing page
    }
  };

  const onEditorDidMount: OnMount = (monacoEditor) => {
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
    } catch (err: unknown) {
      if (err instanceof Error) {
        console.log("Error during prettier formatting", err.message);
      } else {
        console.log("Unknown error during prettier formatting", err);
      }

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
      </Stack>
    </Container>
  );
};

export default SnippetEditor;
