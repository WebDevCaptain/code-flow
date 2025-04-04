import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Container, Grid, Typography, Button, Box } from "@mui/material";

import { useNavigate } from "react-router-dom";

import { fetchSnippets } from "../state/action-creators";
import { RootState } from "../state/reducers";

import SnippetCard from "../components/SnippetCard";

const SnippetList: React.FC = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const snippetState = useSelector((state: RootState) => state.snippet);

  useEffect(() => {
    dispatch<any>(fetchSnippets());
  }, [dispatch]);

  return (
    <Container maxWidth="lg">
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        marginTop={"1rem"}
      >
        <Typography variant="h4" gutterBottom>
          My Snippets
        </Typography>
        <Button
          variant="contained"
          color="primary"
          size="small"
          sx={{ padding: "0.5rem 1rem" }}
          onClick={() => navigate("/editor")}
        >
          Create New Snippet
        </Button>
      </Box>

      <Grid container spacing={1} style={{ marginTop: "1rem" }}>
        {snippetState.snippets.map((snippet) => (
          <Grid xs={12} sm={6} md={4} key={snippet._id}>
            <SnippetCard snippet={snippet} />
          </Grid>
        ))}
      </Grid>
    </Container>
  );
};

export default SnippetList;
