import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { Provider } from "react-redux";
import { store } from "./state";
import { useTypedSelector } from "./hooks/use-typed-selector";

import Header from "./components/Header";

const Login = React.lazy(() => import("./pages/Login"));
const Signup = React.lazy(() => import("./pages/Signup"));
const SnippetList = React.lazy(() => import("./pages/SnippetList"));
const SnippetEditor = React.lazy(() => import("./pages/SnippetEditor"));
const UnifiedEditor = React.lazy(() => import("./pages/UnifiedEditor"));
const PublicSnippetsPage = React.lazy(
  () => import("./pages/PublicSnippetsPage"),
);

const App: React.FC = () => {
  const isAuthenticated = useTypedSelector(
    (state) => state.auth.isAuthenticated,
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
            <Route path="/public-snippets" element={<PublicSnippetsPage />} />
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
