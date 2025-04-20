import React, { useState, useEffect } from "react";
import { useDispatch } from "react-redux";
import { login } from "../state/action-creators";
import { useTypedSelector } from "../hooks/use-typed-selector";
import { Container, TextField, Button, Typography, Box } from "@mui/material";
import { Link, useNavigate } from "react-router-dom";
import { AppDispatch } from "../state/dispatch";

const Login: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();

  const auth = useTypedSelector((state) => state.auth);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (auth.isAuthenticated) {
      console.log("Authenticated, redirecting to /");
      navigate("/");
    }
  }, [auth.isAuthenticated, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    await dispatch(login(username, password));

    if (auth.isAuthenticated) {
      console.log("Authenticated, redirecting to /");
      navigate("/");
    } else {
      console.log("Not authenticated, not redirecting");
    }
  };

  return (
    <Box
      display="flex"
      justifyContent="center"
      alignItems="center"
      height="100vh"
    >
      <Container maxWidth="sm">
        <Typography variant="h4" gutterBottom align="center">
          Login to CodeFlow
        </Typography>
        <form onSubmit={handleLogin}>
          <TextField
            label="Username"
            fullWidth
            margin="normal"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <TextField
            label="Password"
            type="password"
            fullWidth
            margin="normal"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {auth.error && <Typography color="error">{auth.error}</Typography>}
          <Button
            variant="contained"
            fullWidth
            color="primary"
            type="submit"
            sx={{ marginTop: "1rem" }}
          >
            Login
          </Button>
        </form>
        <Typography
          variant="body1"
          marginTop={4}
          sx={{
            textAlign: "center",
          }}
        >
          Don't have an account? <Link to="/signup">Sign Up</Link>
        </Typography>
      </Container>
    </Box>
  );
};

export default Login;
