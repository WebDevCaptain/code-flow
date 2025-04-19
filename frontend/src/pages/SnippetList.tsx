import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  Container,
  Grid,
  Typography,
  Button,
  Box,
  TextField,
  FormControlLabel,
  Switch,
  CircularProgress,
  InputAdornment,
} from "@mui/material";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import SearchIcon from "@mui/icons-material/Search";

import SnippetCard from "../components/SnippetCard";

import { fetchSnippets } from "../state/action-creators";
import { AppDispatch } from "../state/dispatch";
import { useTypedSelector } from "../hooks/use-typed-selector";

const SnippetList: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { snippets, totalCount } = useTypedSelector((state) => state.snippet);

  // Local state for search & pagination
  const [searchTerm, setSearchTerm] = useState("");
  const [collaboratorOnly, setCollaboratorOnly] = useState(false);
  const [page, setPage] = useState(1);
  const limit = 12;

  // isFetchingRef: prevents duplicate requests.
  const isFetchingRef = useRef(false);

  // Sentinel reference for infinite scroll
  const observerRef = useRef<HTMLDivElement>(null);

  // Function to load more snippets (for the next page)
  const loadMore = useCallback(async () => {
    if (isFetchingRef.current) return;
    console.log(
      "Loading more snippets..." + `, page: ${page}, limit: ${limit}`,
    );
    isFetchingRef.current = true;
    await dispatch(
      fetchSnippets(
        searchTerm,
        collaboratorOnly,
        page,
        limit,
        false, // not a reset; append results
      ),
    );
    setPage((prevPage) => prevPage + 1);
    isFetchingRef.current = false;
  }, [dispatch, searchTerm, collaboratorOnly, page, limit]);

  // Reset and fetch snippets when searchTerm or collaboratorOnly changes
  useEffect(() => {
    setPage(1);
    // Reset the snippet list (reset=true)

    dispatch(fetchSnippets(searchTerm, collaboratorOnly, 1, limit, true));
  }, [dispatch, searchTerm, collaboratorOnly, limit]);

  // IntersectionObserver for infinite scrolling:
  useEffect(() => {
    const observerCallback = (entries: IntersectionObserverEntry[]) => {
      const entry = entries[0];

      if (
        entry.isIntersecting &&
        snippets.length < totalCount &&
        !isFetchingRef.current
      ) {
        console.log("Intersection observer triggered", {
          isIntersecting: entry.isIntersecting,
          snippetsLength: snippets.length,
          totalCount,
        });
        loadMore();
      }
    };

    const observer = new IntersectionObserver(observerCallback, {
      threshold: 0.1,
    });

    const obsRef = observerRef.current;

    if (observerRef.current) {
      observer.observe(obsRef);
    }

    return () => {
      if (obsRef) {
        observer.unobserve(obsRef);
      }
    };
  }, [loadMore, snippets.length, totalCount]);

  return (
    <Container maxWidth="lg">
      <Box display="flex" flexDirection="column" gap={2} marginTop="1rem">
        <Box display="flex" justifyContent="space-between" alignItems="center">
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
        <Box
          display="flex"
          flexDirection={{ xs: "column", sm: "row" }}
          gap={2}
          alignItems="center"
        >
          <TextField
            variant="outlined"
            size="small"
            label="Search by title"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" />
                  </InputAdornment>
                ),
              },
            }}
            fullWidth
          />
          <FormControlLabel
            control={
              <Switch
                checked={collaboratorOnly}
                onChange={(e) => setCollaboratorOnly(e.target.checked)}
                color="primary"
              />
            }
            label="Collaborator Only"
          />
        </Box>
      </Box>

      <Grid container spacing={2} marginTop="1rem">
        {snippets.map((snippet) => (
          <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={snippet._id}>
            <SnippetCard snippet={snippet} />
          </Grid>
        ))}
      </Grid>

      {/* Sentinel element for infinite scrolling */}
      <div ref={observerRef} style={{ height: 20, marginTop: "1rem" }} />

      {isFetchingRef.current && (
        <Box display="flex" justifyContent="center" margin="1rem">
          <CircularProgress />
        </Box>
      )}
    </Container>
  );
};

export default SnippetList;
