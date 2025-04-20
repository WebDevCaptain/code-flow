import React, { useState } from "react";
import { useDispatch } from "react-redux";
import { signup } from "../state/action-creators";
import { Container, TextField, Button, Typography, Box } from "@mui/material";
import { Link, useNavigate } from "react-router-dom";
import { AppDispatch } from "../state/dispatch";

const Signup: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    await dispatch(signup(username, email, password));
    navigate("/");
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
          Sign Up to CodeFlow
        </Typography>
        <form onSubmit={handleSignup}>
          <TextField
            label="Username"
            fullWidth
            margin="normal"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <TextField
            label="Email"
            type="email"
            fullWidth
            margin="normal"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <TextField
            label="Password"
            type="password"
            fullWidth
            margin="normal"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button
            variant="contained"
            color="primary"
            type="submit"
            fullWidth
            sx={{ marginTop: "1rem" }}
          >
            Sign Up
          </Button>
        </form>
        <Typography variant="body1" marginTop={4} sx={{ textAlign: "center" }}>
          Already have an account? <Link to="/login">Login</Link>
        </Typography>
      </Container>
    </Box>
  );
};

export default Signup;
