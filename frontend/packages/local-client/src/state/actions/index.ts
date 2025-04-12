import { ActionType } from "../action-types";
import { CellTypes, Cell } from "../cell";
import { Snippet } from "../reducers/snippetReducer";

export type Direction = "up" | "down";

export interface MoveCellAction {
  type: ActionType.MOVE_CELL;
  payload: {
    id: string;
    direction: Direction;
  };
}

export interface DeleteCellAction {
  type: ActionType.DELETE_CELL;
  payload: string;
}

export interface InsertCellAfterAction {
  type: ActionType.INSERT_CELL_AFTER;
  payload: {
    id: string | null;
    type: CellTypes;
  };
}

export interface UpdateCellAction {
  type: ActionType.UPDATE_CELL;
  payload: {
    id: string;
    content: string;
  };
}

export interface BundleStartAction {
  type: ActionType.BUNDLE_START;
  payload: {
    cellId: string;
  };
}

export interface BundleCompleteAction {
  type: ActionType.BUNDLE_COMPLETE;
  payload: {
    cellId: string;
    bundle: {
      code: string;
      err: string;
    };
  };
}

export interface FetchCellsAction {
  type: ActionType.FETCH_CELLS;
}

export interface FetchCellsCompleteAction {
  type: ActionType.FETCH_CELLS_COMPLETE;
  payload: Cell[];
}

export interface FetchCellsErrorAction {
  type: ActionType.FETCH_CELLS_ERROR;
  payload: string;
}

export interface SaveCellsErrorAction {
  type: ActionType.SAVE_CELLS_ERROR;
  payload: string;
}

export interface LoginSuccessAction {
  type: ActionType.LOGIN_SUCCESS;
  payload: {
    user: {
      username: string;
    };
    token: string;
    userId: string;
  };
}

export interface LoginFailureAction {
  type: ActionType.LOGIN_FAILURE;
  payload: string;
}

export interface LogoutAction {
  type: ActionType.LOGOUT;
}

export interface FetchSnippetsSucessAction {
  type: ActionType.FETCH_SNIPPETS_SUCCESS;
  payload: {
    snippets: Snippet[];
    totalCount: number;
  };
}

export interface FetchSnippetsResetAction {
  type: ActionType.FETCH_SNIPPETS_RESET;
  payload: {
    snippets: Snippet[];
    totalCount: number;
  };
}

export interface FetchSnippetsFailureAction {
  type: ActionType.FETCH_SNIPPETS_FAILURE;
  payload: string;
}

export interface FetchSnippetSuccessAction {
  type: ActionType.FETCH_SNIPPET_SUCCESS;
  payload: Snippet;
}

export interface FetchSnippetFailureAction {
  type: ActionType.FETCH_SNIPPET_FAILURE;
  payload: string;
}

export interface AddCollaboratorAction {
  type: ActionType.ADD_COLLABORATOR_SUCCESS;
  payload: Snippet;
}

export interface RemoveCollaboratorAction {
  type: ActionType.REMOVE_COLLABORATOR_SUCCESS;
  payload: Snippet;
}

export type Action =
  | MoveCellAction
  | DeleteCellAction
  | InsertCellAfterAction
  | UpdateCellAction
  | BundleCompleteAction
  | BundleStartAction
  | FetchCellsAction
  | FetchCellsCompleteAction
  | FetchCellsErrorAction
  | SaveCellsErrorAction
  | LoginSuccessAction
  | LoginFailureAction
  | LogoutAction
  | FetchSnippetsSucessAction
  | FetchSnippetsResetAction
  | FetchSnippetsFailureAction
  | FetchSnippetSuccessAction
  | FetchSnippetFailureAction
  | AddCollaboratorAction
  | RemoveCollaboratorAction;
