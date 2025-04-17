import { Dispatch } from "redux";

import api from "../../api/api";
import { AxiosError } from "axios";

import { AppDispatch } from "../dispatch";
import { ActionType } from "../action-types";
import { Action } from "../actions";
import { Snippet } from "../reducers/snippetReducer";

// <---- Auth Actions ---->
export const login =
  (username: string, password: string) =>
  async (dispatch: Dispatch<Action>) => {
    try {
      const response = await api.post("/auth/login", { username, password });
      const { access_token, userId } = response.data;
      // decode user info if needed
      localStorage.setItem("access_token", access_token);
      localStorage.setItem("userId", userId);
      dispatch({
        type: ActionType.LOGIN_SUCCESS,
        payload: { user: { username }, token: access_token, userId },
      });
    } catch (error: unknown) {
      if (error instanceof AxiosError) {
        dispatch({
          type: ActionType.LOGIN_FAILURE,
          payload: error.response.data.message,
        });
      }
    }
  };

export const signup =
  (username: string, email: string, password: string) =>
  async (dispatch: AppDispatch) => {
    try {
      await api.post("/auth/signup", { username, email, password });
      // Optionally login right away
      await dispatch(login(username, password));
    } catch (error: unknown) {
      if (error instanceof AxiosError) {
        dispatch({
          type: ActionType.LOGIN_FAILURE,
          payload: error.response.data.message,
        });
      }
    }
  };

export const logout = () => (dispatch: Dispatch<Action>) => {
  localStorage.removeItem("access_token");
  localStorage.removeItem("userId");
  dispatch({ type: ActionType.LOGOUT });
};

// <---- Snippet Actions ----->
export const fetchSnippets =
  (
    searchTerm: string = "",
    collaboratorOnly: boolean = false,
    page: number = 1,
    limit: number = 15,
    reset: boolean = true,
  ) =>
  async (dispatch: Dispatch<Action>) => {
    try {
      const response = await api.get("/snippets", {
        params: {
          title: searchTerm,
          collaboratorOnly,
          page,
          limit,
        },
      });

      if (reset) {
        dispatch({
          type: ActionType.FETCH_SNIPPETS_RESET,
          payload: response.data,
        });
      } else {
        dispatch({
          type: ActionType.FETCH_SNIPPETS_SUCCESS,
          payload: response.data,
        });
      }
    } catch (error: unknown) {
      if (error instanceof AxiosError) {
        dispatch({
          type: ActionType.FETCH_SNIPPETS_FAILURE,
          payload: error.response.data.message,
        });
      }
    }
  };

export const fetchSnippet =
  (id: string) => async (dispatch: Dispatch<Action>) => {
    try {
      const response = await api.get(`/snippets/${id}`);
      dispatch({
        type: ActionType.FETCH_SNIPPET_SUCCESS,
        payload: response.data,
      });
    } catch (error: unknown) {
      if (error instanceof AxiosError) {
        dispatch({
          type: ActionType.FETCH_SNIPPET_FAILURE,
          payload: error.response.data.message,
        });
      }
    }
  };

export const createSnippet =
  (snippetData: Partial<Snippet>) => async (dispatch: AppDispatch) => {
    try {
      await api.post("/snippets", snippetData);
      await dispatch(fetchSnippets());
    } catch (error: unknown) {
      console.error(error);
    }
  };

export const updateSnippet =
  (id: string, snippetData: Partial<Snippet>) =>
  async (dispatch: AppDispatch) => {
    try {
      await api.patch(`/snippets/${id}`, snippetData);
      await dispatch(fetchSnippets());
    } catch (error: unknown) {
      console.error(error);
    }
  };

export const deleteSnippet = (id: string) => async (dispatch: AppDispatch) => {
  try {
    await api.delete(`/snippets/${id}`);
    await dispatch(fetchSnippets());
  } catch (error: unknown) {
    console.error(error);
  }
};

export const executeSnippet = (id: string) => async () => {
  try {
    const response = await api.post(`/snippets/${id}/execute`);
    // Handle execution result (e.g. show modal)
    return response.data;
  } catch (error: unknown) {
    console.error(error);
  }
};

// <---- Collaborator Actions ---->
export const addCollaborator =
  (snippetId: string, username: string) => async (dispatch: AppDispatch) => {
    try {
      const response = await api.post(`/snippets/${snippetId}/collaborators`, {
        username,
      });
      dispatch({
        type: ActionType.ADD_COLLABORATOR_SUCCESS,
        payload: response.data,
      });
      return response.data;
    } catch (error: unknown) {
      console.error(error);
    }
  };

export const removeCollaborator =
  (snippetId: string, username: string) => async (dispatch: AppDispatch) => {
    try {
      const response = await api.delete(
        `/snippets/${snippetId}/collaborators/${username}`,
      );
      dispatch({
        type: ActionType.REMOVE_COLLABORATOR_SUCCESS,
        payload: response.data,
      });
      return response.data;
    } catch (error: unknown) {
      console.error(error);
    }
  };
