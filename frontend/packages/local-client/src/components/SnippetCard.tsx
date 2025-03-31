// src/components/SnippetCard.tsx
import React from "react";
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Button,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { Snippet } from "../state/reducers/snippetReducer";

interface SnippetCardProps {
  snippet: Snippet;
}

const SnippetCard: React.FC<SnippetCardProps> = ({ snippet }) => {
  const navigate = useNavigate();
  return (
    <Card>
      <CardContent>
        <Typography variant="h6">{snippet.title}</Typography>
        <Typography variant="body2" color="textSecondary">
          {snippet.language.toUpperCase()}
        </Typography>
      </CardContent>
      <CardActions>
        <Button size="small" onClick={() => navigate(`/editor/${snippet._id}`)}>
          Edit
        </Button>
        <Button
          size="small"
          onClick={() => navigate(`/collaborate/${snippet._id}`)}
        >
          Collaborate
        </Button>
      </CardActions>
    </Card>
  );
};

export default SnippetCard;
