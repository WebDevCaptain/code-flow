import React from "react";
import {
  Card,
  CardContent,
  CardActions,
  CardMedia,
  Typography,
  Button,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
// import EditIcon from "@mui/icons-material/Edit";
import GroupIcon from "@mui/icons-material/Group";
import { Snippet } from "../state/reducers/snippetReducer";

interface SnippetCardProps {
  snippet: Snippet;
  sx?: React.CSSProperties;
}

const languageImages = {
  javascript:
    "https://upload.wikimedia.org/wikipedia/commons/9/99/Unofficial_JavaScript_logo_2.svg",
  python:
    "https://upload.wikimedia.org/wikipedia/commons/c/c3/Python-logo-notext.svg",
};

const SnippetCard: React.FC<SnippetCardProps> = ({ snippet, sx }) => {
  const navigate = useNavigate();
  const languageKey = snippet.language.toLowerCase();
  const languageImageUrl = languageImages[languageKey];

  return (
    <Card
      sx={{
        borderRadius: 2,
        boxShadow: 3,
        transition: "transform 0.3s",
        "&:hover": { transform: "scale(1.05)" },
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-evenly",
        height: "180px",
        maxWidth: 345,
        m: 2,
        position: "relative",
        ...sx,
      }}
      variant="outlined"
      onClick={() => navigate(`/collaborate/${snippet._id}`)}
    >
      <CardContent
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          paddingBottom: 8,
        }}
      >
        {languageImageUrl && (
          <CardMedia
            component="img"
            image={languageImageUrl}
            alt={snippet.language}
            sx={{ width: 64, height: 64, mb: 2 }}
          />
        )}
        <Typography variant="h6" gutterBottom>
          {snippet.title.slice(0, 20) +
            (snippet.title.length > 20 ? "..." : "")}
        </Typography>
      </CardContent>

      <CardActions
        disableSpacing
        sx={{
          display: "flex",
          flexDirection: "column",
          padding: 0,
          justifyContent: "space-around",
          alignItems: "center",
        }}
      >
        <Button
          variant="outlined"
          color="primary"
          size="large"
          startIcon={<GroupIcon />}
          onClick={() => navigate(`/collaborate/${snippet._id}`)}
          sx={{
            width: "100%",
            transition: "background-color 0.3s",
            "&:hover": {
              backgroundColor: "primary.dark",
              color: "white",
            },
            position: "absolute",
            bottom: 0,
            left: 0,
          }}
        >
          Collaborate
        </Button>
      </CardActions>
    </Card>
  );
};

export default SnippetCard;
