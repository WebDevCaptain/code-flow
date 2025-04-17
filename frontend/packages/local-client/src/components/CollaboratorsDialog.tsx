import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  List,
  ListItem,
  ListItemText,
  IconButton,
  Typography,
  Divider,
  Box,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import { useDispatch } from "react-redux";
import { addCollaborator, removeCollaborator } from "../state/action-creators";
import { AppDispatch } from "../state/dispatch";
import { Snippet } from "../state/reducers/snippetReducer";

interface Collaborator {
  username: string;
  _id: string;
}

interface CollaboratorDialogProps {
  open: boolean;
  onClose: () => void;
  snippetId: string;
  currentCollaborators: Collaborator[]; // Array of usernames (or userIds) currently assigned as collaborators
  // Optionally, you can pass the snippet owner id too if needed.
}

const CollaboratorDialog: React.FC<CollaboratorDialogProps> = ({
  open,
  onClose,
  snippetId,
  currentCollaborators,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const [username, setUsername] = useState("");
  const [localList, setLocalList] = useState<Collaborator[]>([]);

  // Initialize local list on open
  useEffect(() => {
    if (open) {
      setLocalList(currentCollaborators);
      setUsername("");
    }
  }, [open, currentCollaborators]);

  const handleAdd = async () => {
    if (username.trim() === "") return;
    // Dispatch Redux action for adding a collaborator by username.
    // The action returns the updated collaborator list as result.
    const result = await dispatch(addCollaborator(snippetId, username.trim()));
    // Update the local list with the result (if returned) or simply append the username.
    if (result && result.collaborators) {
      setLocalList(result.collaborators);
    } else if (!localList.includes(username.trim())) {
      setLocalList([...localList, username.trim()]);
    }
    setUsername("");
  };

  const handleRemove = async (collabUsername: string) => {
    // Dispatch Redux action to remove this collaborator.
    const result = await dispatch(
      removeCollaborator(snippetId, collabUsername),
    );
    if (result && result.collaborators) {
      setLocalList(result.collaborators);
    } else {
      setLocalList(localList.filter((u) => u !== collabUsername));
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Manage Collaborators</DialogTitle>
      <DialogContent>
        <Typography variant="body2" gutterBottom>
          Add collaborators by entering their username.
        </Typography>
        <Box display="flex" gap={1} mb={2}>
          <TextField
            label="Username"
            fullWidth
            size="small"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <Button variant="contained" color="primary" onClick={handleAdd}>
            Add
          </Button>
        </Box>
        <Divider />

        <List>
          {localList.length === 0 ? (
            <Typography variant="caption" color="textSecondary">
              No collaborators yet.
            </Typography>
          ) : (
            localList.map((user) => (
              <ListItem
                key={user._id}
                secondaryAction={
                  <IconButton
                    edge="end"
                    onClick={() => handleRemove(user.username)}
                  >
                    <DeleteIcon color="error" />
                  </IconButton>
                }
              >
                <ListItemText primary={user.username} />
              </ListItem>
            ))
          )}
        </List>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} variant="outlined" color="inherit">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CollaboratorDialog;
