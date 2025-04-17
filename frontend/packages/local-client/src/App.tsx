import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { useSelector, Provider } from "react-redux";

import { store } from "./state";
import { RootState } from "./state/reducers";

import Login from "./pages/Login";
import Signup from "./pages/Signup";
import SnippetList from "./pages/SnippetList";
import SnippetEditor from "./pages/SnippetEditor";
import CollaborativeSession from "./pages/CollaborativeSession";
import Header from "./components/Header";
import UnifiedEditor from "./pages/UnifiedEditor";

const App: React.FC = () => {
  const isAuthenticated = useSelector(
    (state: RootState) => state.auth.isAuthenticated,
  );

  return (
    <Router>
      {isAuthenticated && <Header />}
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        {isAuthenticated ? (
          <>
            <Route path="/" element={<SnippetList />} />
            <Route path="/editor/:id?" element={<SnippetEditor />} />
            <Route path="/collaborate/:id" element={<UnifiedEditor />} />
          </>
        ) : (
          <Route path="*" element={<Navigate to="/login" />} />
        )}
      </Routes>
    </Router>
  );
};

const AppWithProvider = () => {
  return (
    <Provider store={store}>
      <App />
    </Provider>
  );
};

export default AppWithProvider;
