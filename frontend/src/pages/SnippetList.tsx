import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  Container,
  Grid,
  Typography,
  Button,
  Box,
  TextField,
  Chip,
  CircularProgress,
} from "@mui/material";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";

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
  const [debouncedSearch, setDebouncedSearch] = useState(searchTerm);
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
        debouncedSearch,
        collaboratorOnly,
        page,
        limit,
        false, // not a reset; append results
      ),
    );
    setPage((prevPage) => prevPage + 1);
    isFetchingRef.current = false;
  }, [dispatch, debouncedSearch, collaboratorOnly, page, limit]);

  // Reset and fetch snippets when searchTerm or collaboratorOnly changes
  useEffect(() => {
    setPage(1);
    // Reset the snippet list (reset=true)

    dispatch(fetchSnippets(debouncedSearch, collaboratorOnly, 1, limit, true));
  }, [dispatch, debouncedSearch, collaboratorOnly, limit]);

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(searchTerm), 300);
    return () => clearTimeout(handler);
  }, [searchTerm]);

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
    <Container maxWidth="lg" sx={{ position: "relative" }}>
      <Box display="flex" flexDirection="column" gap={2} marginTop="0.5rem">
        <Box
          sx={{
            mb: 4,
            py: 3,
            textAlign: "center",
            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            color: "white",
            borderRadius: 2,
            position: "relative",
          }}
        >
          <Typography variant="h4" fontWeight="bold">
            My Snippets
          </Typography>
          <Typography variant="subtitle1" sx={{ opacity: 0.9 }}>
            Create, search and manage your code snippets in one place
          </Typography>

          <Button
            variant="contained"
            color="info"
            startIcon={<AddIcon />}
            onClick={() => {
              navigate("/editor");
            }}
            sx={{
              position: "absolute",
              bottom: -48,
              zIndex: 100,
              fontWeight: 600,
              right: 0,
              textTransform: "none",
              borderRadius: 2,
              boxShadow: 4,
              "&:hover": { transform: "scale(1.05)" },
            }}
          >
            Create New Snippet
          </Button>
        </Box>

        <Box
          sx={{
            position: "sticky",
            top: 80,
            zIndex: 10,
            backdropFilter: "blur(6px)",
            backgroundColor: (theme) => theme.palette.background.default + "cc",
            py: 2,
            mb: 3,
            borderRadius: 1,
          }}
        >
          <Grid container spacing={2} alignItems="center">
            <Grid size={{ xs: 4, sm: 7, md: 9 }}>
              <TextField
                fullWidth
                placeholder="Search snippets by title…"
                size="small"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                slotProps={{
                  input: {
                    startAdornment: (
                      <SearchIcon sx={{ mr: 1 }} color="action" />
                    ),
                  },
                }}
              />
            </Grid>
            <Grid
              size={{ xs: 8, sm: 5, md: 3 }}
              sx={{
                display: "flex",
                justifyContent: "flex-end",
              }}
            >
              <Chip
                label="Private Snippets"
                clickable
                color={collaboratorOnly ? "default" : "primary"}
                onClick={() => setCollaboratorOnly(false)}
              />
              <Chip
                label="Collaborations"
                clickable
                color={collaboratorOnly ? "primary" : "default"}
                onClick={() => setCollaboratorOnly(true)}
                sx={{ ml: 1 }}
              />
            </Grid>
          </Grid>
        </Box>
      </Box>

      <Grid container spacing={2} marginTop="1rem">
        {snippets.map((snippet) => (
          <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={snippet._id}>
            <SnippetCard snippet={snippet} />
          </Grid>
        ))}
      </Grid>

      {isFetchingRef.current && (
        <Box display="flex" justifyContent="center" margin="1rem">
          <CircularProgress />
        </Box>
      )}

      {/* Sentinel element for infinite scrolling */}
      <div ref={observerRef} style={{ height: 20, marginTop: "1rem" }} />
    </Container>
  );
};

export default SnippetList;
