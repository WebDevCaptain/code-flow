/* eslint-disable @typescript-eslint/no-explicit-any */
// import axios from "axios";
import { Dispatch } from "redux";
import { AppDispatch } from "../dispatch";
import { RootState } from "../reducers/index";
import bundle from "../../bundler";
import { ActionType } from "../action-types";
import {
  DeleteCellAction,
  Direction,
  InsertCellAfterAction,
  MoveCellAction,
  UpdateCellAction,
  Action,
} from "../actions";
import { Cell, CellTypes } from "../cell";
import { getCellsFromDB, saveCellsInDB } from "../cells-db";
import api from "../../api/api";
import { Snippet } from "../reducers/snippetReducer";

export const updateCell = (id: string, content: string): UpdateCellAction => {
  return {
    type: ActionType.UPDATE_CELL,
    payload: {
      id,
      content,
    },
  };
};

export const deleteCell = (id: string): DeleteCellAction => {
  return {
    type: ActionType.DELETE_CELL,
    payload: id,
  };
};

export const moveCell = (id: string, direction: Direction): MoveCellAction => {
  return {
    type: ActionType.MOVE_CELL,
    payload: {
      id,
      direction,
    },
  };
};

export const insertCellAfter = (
  id: string | null,
  cellType: CellTypes,
): InsertCellAfterAction => {
  return {
    type: ActionType.INSERT_CELL_AFTER,
    payload: {
      id,
      type: cellType,
    },
  };
};

export const createBundle = (cellId: string, input: string) => {
  return async (dispatch: Dispatch<Action>) => {
    dispatch({
      type: ActionType.BUNDLE_START,
      payload: {
        cellId,
      },
    });

    const result = await bundle(input);

    dispatch({
      type: ActionType.BUNDLE_COMPLETE,
      payload: {
        cellId,
        bundle: {
          code: result.code,
          err: result.error,
        },
      },
    });
  };
};

export const fetchCells = () => {
  return async (dispatch: Dispatch<Action>) => {
    dispatch({
      type: ActionType.FETCH_CELLS,
    });

    try {
      // const { data }: { data: Cell[] } = await axios.get("/cells");
      const { data }: { data: Cell[] } = await getCellsFromDB();

      dispatch({
        type: ActionType.FETCH_CELLS_COMPLETE,
        payload: data,
      });
    } catch (err: any) {
      dispatch({
        type: ActionType.FETCH_CELLS_ERROR,
        payload: err.message,
      });
    }
  };
};

export const saveCells = () => {
  return async (dispatch: Dispatch<Action>, getState: () => RootState) => {
    const {
      cells: { data, order },
    } = getState();

    const cells = order.map((id) => data[id]);

    try {
      // await axios.post("/cells", {
      //   cells,
      // });
      await saveCellsInDB(cells);
    } catch (err: any) {
      dispatch({
        type: ActionType.SAVE_CELLS_ERROR,
        payload: err.message,
      });
    }
  };
};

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
    } catch (error: any) {
      dispatch({
        type: ActionType.LOGIN_FAILURE,
        payload: error.response.data.message,
      });
    }
  };

export const signup =
  (username: string, email: string, password: string) =>
  async (dispatch: AppDispatch) => {
    try {
      await api.post("/auth/signup", { username, email, password });
      // Optionally login right away
      await dispatch(login(username, password));
    } catch (error: any) {
      dispatch({
        type: ActionType.LOGIN_FAILURE,
        payload: error.response.data.message,
      });
    }
  };

export const logout = () => (dispatch: Dispatch<Action>) => {
  localStorage.removeItem("access_token");
  localStorage.removeItem("userId");
  dispatch({ type: ActionType.LOGOUT });
};

// <---- Snippet Actions ---->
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

      // Simulate a 5 sec delay
      // await new Promise((resolve) => setTimeout(resolve, 5000));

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
    } catch (error: any) {
      dispatch({
        type: ActionType.FETCH_SNIPPETS_FAILURE,
        payload: error.response.data.message,
      });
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
    } catch (error: any) {
      dispatch({
        type: ActionType.FETCH_SNIPPET_FAILURE,
        payload: error.response.data.message,
      });
    }
  };

export const createSnippet =
  (snippetData: Partial<Snippet>) => async (dispatch: AppDispatch) => {
    try {
      await api.post("/snippets", snippetData);
      await dispatch(fetchSnippets());
    } catch (error: any) {
      console.error(error);
    }
  };

export const updateSnippet =
  (id: string, snippetData: Partial<Snippet>) =>
  async (dispatch: AppDispatch) => {
    try {
      await api.patch(`/snippets/${id}`, snippetData);
      await dispatch(fetchSnippets());
    } catch (error: any) {
      console.error(error);
    }
  };

export const deleteSnippet = (id: string) => async (dispatch: AppDispatch) => {
  try {
    await api.delete(`/snippets/${id}`);
    await dispatch(fetchSnippets());
  } catch (error: any) {
    console.error(error);
  }
};

export const executeSnippet = (id: string) => async () => {
  try {
    const response = await api.post(`/snippets/${id}/execute`);
    // Handle execution result (e.g. show modal)
    return response.data;
  } catch (error: any) {
    console.error(error);
  }
};

// <---- Collaborator Actions ---->
// Add collaborator: expects snippetId and collaborator username.
export const addCollaborator =
  (snippetId: string, username: string) => async (dispatch: any) => {
    try {
      const response = await api.post(`/snippets/${snippetId}/collaborators`, {
        username,
      });
      dispatch({
        type: ActionType.ADD_COLLABORATOR_SUCCESS,
        payload: response.data, // response data should include the updated snippet with collaborators
      });
      return response.data;
    } catch (error) {
      console.error(error);
      // Handle error appropriately (e.g., dispatch error action)
    }
  };

// Remove collaborator: expects snippetId and collaborator username.
export const removeCollaborator =
  (snippetId: string, username: string) => async (dispatch: any) => {
    try {
      const response = await api.delete(
        `/snippets/${snippetId}/collaborators/${username}`,
      );
      dispatch({
        type: ActionType.REMOVE_COLLABORATOR_SUCCESS,
        payload: response.data,
      });
      return response.data;
    } catch (error) {
      console.error(error);
    }
  };
