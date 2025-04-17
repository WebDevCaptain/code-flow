import { ActionType } from "../action-types";
import { Snippet } from "../reducers/snippetReducer";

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
