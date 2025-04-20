// src/components/Header.tsx
import React from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Tooltip,
  Divider,
  Box,
  Button,
} from "@mui/material";
import LogoutIcon from "@mui/icons-material/Logout";
import CodeIcon from "@mui/icons-material/Code";
import { useDispatch } from "react-redux";
import { logout } from "../state/action-creators";
import { useNavigate, Link } from "react-router-dom";
import { AppDispatch } from "../state/dispatch";

const Header: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const handleLogout = () => {
    dispatch(logout());
    navigate("/login");
  };

  const navItems = ["Public Snippets", "My Snippets"];

  const handleNavigation = (event: React.MouseEvent<HTMLButtonElement>) => {
    const item = event.currentTarget.textContent;
    if (item === "My Snippets") {
      navigate("/");
    } else if (item === "Public Snippets") {
      navigate("/public-snippets");
    } else {
      navigate("/");
    }
  };

  return (
    <AppBar
      position="sticky"
      sx={{
        background:
          "linear-gradient(135deg,rgb(23, 47, 154) 0%,rgb(109, 9, 209) 100%)",
        color: "white",
        fontWeight: 600,
      }}
    >
      <Toolbar>
        <Typography
          variant="h6"
          component={Link}
          to="/"
          style={{
            textDecoration: "none",
            color: "inherit",
            flexGrow: 1,
            display: "flex",
            alignItems: "center",
          }}
        >
          <IconButton edge="start" color="inherit" aria-label="Codeflow">
            <CodeIcon />
          </IconButton>
          Codeflow
        </Typography>

        <Divider />

        <Box sx={{ display: { xs: "none", sm: "block" } }}>
          {navItems.map((item) => (
            <Button
              key={item}
              onClick={handleNavigation}
              sx={{ color: "#fff", mr: 2, backgroundColor: "transparent" }}
            >
              {item}
            </Button>
          ))}
        </Box>

        <Tooltip title="Logout">
          <IconButton
            onClick={handleLogout}
            color="primary"
            sx={{
              bgcolor: "background.paper",
              boxShadow: 1,
              "&:hover": { bgcolor: "grey.100" },
              zIndex: 10,
            }}
          >
            <LogoutIcon />
          </IconButton>
        </Tooltip>
      </Toolbar>
    </AppBar>
  );
};

export default Header;
