import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Container,
  Box,
  Typography,
  TextField,
  InputAdornment,
  Grid,
  Skeleton,
  CircularProgress,
  Fab,
  useScrollTrigger,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import SnippetCard from "../components/SnippetCard";
import api from "../api/api";
import { Snippet } from "../state/reducers/snippetReducer";

const LIMIT = 12;

const PublicSnippetsPage: React.FC = () => {
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const isFetchingRef = useRef(false);
  const observer = useRef<IntersectionObserver>(null);

  // Reset on new search
  useEffect(() => {
    setSnippets([]);
    setPage(1);
    setHasMore(true);
  }, [search]);

  // Fetch snippets
  useEffect(() => {
    const load = async () => {
      if (!hasMore) return; // stop when no more pages :contentReference[oaicite:0]{index=0}
      setLoading(true);
      isFetchingRef.current = true;

      try {
        const { data } = await api.get<{ snippets: Snippet[] }>(
          "/snippets/public",
          { params: { title: search, page, limit: LIMIT } },
        );
        setSnippets((prev) => [
          ...prev,
          ...data.snippets.filter(
            (snippet) => !prev.map((s) => s._id).includes(snippet._id),
          ),
        ]);
        // if fewer than LIMIT returned, no more pages :contentReference[oaicite:1]{index=1}
        setHasMore(data.snippets.length === LIMIT);
      } catch {
        setHasMore(false);
      } finally {
        setLoading(false);
        isFetchingRef.current = false;
      }
    };
    load();
  }, [search, page, hasMore]);

  // Infinite scroll observer on last card
  const lastRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (loading || !hasMore) return; // guard against extra triggers :contentReference[oaicite:2]{index=2}
      if (observer.current) observer.current.disconnect(); // cleanup :contentReference[oaicite:3]{index=3}
      observer.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && !isFetchingRef.current) {
          setPage((p) => p + 1);
        }
      });
      if (node) observer.current.observe(node);
    },
    [loading, hasMore],
  );

  // Back-to-top FAB
  const trigger = useScrollTrigger({ threshold: 300 }); // MUI hook :contentReference[oaicite:4]{index=4}
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Gradient Header */}
      <Box
        sx={{
          mb: 4,
          p: 3,
          borderRadius: 2,
          background: "linear-gradient(135deg, #42a5f5 0%, #478ed1 100%)", // vibrant gradient
          color: "common.white",
          textAlign: "center",
          boxShadow: 4,
        }}
      >
        <Typography variant="h4" sx={{ fontWeight: 600 }}>
          Public Snippets
        </Typography>
        <Typography variant="body1" sx={{ opacity: 0.85 }}>
          Discover code shared by the community
        </Typography>
      </Box>

      {/* Search Bar */}
      <Box sx={{ display: "flex", justifyContent: "center", mb: 3 }}>
        <TextField
          size="small"
          placeholder="Search public snippets"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" />
                </InputAdornment>
              ),
            },
          }}
          sx={{ width: "100%", maxWidth: 600 }}
        />
      </Box>

      {/* First‑load Skeletons */}
      {loading && snippets.length === 0 && (
        <Grid container spacing={3}>
          {Array.from({ length: LIMIT }).map((_, i) => (
            <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={i}>
              <Skeleton variant="rectangular" height={160} />{" "}
              {/* skeleton image :contentReference[oaicite:5]{index=5} */}
              <Skeleton height={30} sx={{ mt: 1 }} />
              <Skeleton width="60%" />
            </Grid>
          ))}
        </Grid>
      )}

      {/* No Results State */}
      {!loading && snippets.length === 0 && (
        <Box sx={{ textAlign: "center", mt: 6 }}>
          <Typography variant="h6" color="text.secondary">
            No snippets found.
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Try a different search or check back later.
          </Typography>
        </Box>
      )}

      {/* Snippet Grid */}
      <Grid container spacing={3}>
        {snippets.map((snippet, idx) => {
          const isLast = idx === snippets.length - 1;
          return (
            <Grid
              size={{ xs: 12, sm: 6, md: 4, lg: 3 }}
              key={snippet._id}
              ref={isLast ? lastRef : undefined}
            >
              <SnippetCard snippet={snippet} />
            </Grid>
          );
        })}
      </Grid>

      {/* Loading Spinner for next pages */}
      {loading && snippets.length > 0 && (
        <Box sx={{ display: "flex", justifyContent: "center", mt: 3 }}>
          <CircularProgress />
        </Box>
      )}

      {/* Back to Top FAB */}
      <Fab
        color="primary"
        onClick={scrollToTop}
        sx={{
          position: "fixed",
          bottom: 16,
          right: 16,
          opacity: trigger ? 1 : 0,
          transition: "opacity 0.3s",
        }}
      >
        <KeyboardArrowUpIcon />
      </Fab>
    </Container>
  );
};

export default PublicSnippetsPage;
