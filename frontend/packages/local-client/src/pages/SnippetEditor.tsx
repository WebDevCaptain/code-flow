import React, { useState, useEffect } from "react";
import {
  Container,
  TextField,
  Button,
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
} from "@mui/material";
import SaveIcon from "@mui/icons-material/Save";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import MonacoEditor from "react-monaco-editor";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  createSnippet,
  updateSnippet,
  fetchSnippet,
} from "../state/action-creators";
import { RootState } from "../state/reducers";
import api from "../api/api";

const SnippetEditor: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Local state for form fields
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState<"python" | "javascript">("python");
  const [code, setCode] = useState("");
  const [execResult, setExecResult] = useState<string | null>(null);
  const [openExec, setOpenExec] = useState(false);

  // Get current snippet from Redux store
  const currentSnippet = useSelector(
    (state: RootState) => state.snippet.currentSnippet,
  );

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

  const handleSave = async () => {
    if (id) {
      await dispatch<any>(
        updateSnippet(id, { title, content: code, language }),
      );
    } else {
      await dispatch<any>(createSnippet({ title, content: code, language }));
    }
    navigate("/");
  };

  const handleExecute = async () => {
    if (language === "python") {
      const response = await api.post(`/snippets/${id}/execute`);
      setExecResult(JSON.stringify(response.data.result, null, 2));
    } else {
      try {
        // For JavaScript execution in the browser
        // eslint-disable-next-line no-eval
        const result = eval(code);
        setExecResult(String(result));
      } catch (err: any) {
        setExecResult(err.message);
      }
    }
    setOpenExec(true);
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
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
          borderRadius: 2,
          border: "1px solid #ccc",
          height: "60vh",
          mb: 3,
          overflow: "hidden",
        }}
      >
        <MonacoEditor
          language={language === "python" ? "python" : "javascript"}
          theme="vs-dark"
          value={code}
          onChange={setCode}
          options={{
            automaticLayout: true,
            minimap: { enabled: false },
            fontSize: 16,
          }}
        />
      </Paper>

      {/* Action Buttons */}
      <Stack direction="row" spacing={2} justifyContent="center">
        <Button
          variant="contained"
          color="primary"
          startIcon={<SaveIcon />}
          onClick={handleSave}
        >
          Save Snippet
        </Button>
        <Button
          variant="outlined"
          color="secondary"
          startIcon={<PlayArrowIcon />}
          onClick={handleExecute}
        >
          Execute
        </Button>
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
    </Container>
  );
};

export default SnippetEditor;
