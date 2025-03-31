import { ActionType } from "../action-types";
import { Action } from "../actions";

export interface Snippet {
  _id: string;
  title: string;
  content: string;
  language: string;
  // add other fields later (if need be)
}

export interface SnippetState {
  snippets: Snippet[];
  error?: string;
}

const initialState: SnippetState = {
  snippets: [],
};

const snippetReducer = (state = initialState, action: Action): SnippetState => {
  switch (action.type) {
    case ActionType.FETCH_SNIPPETS_SUCCESS:
      return { ...state, snippets: action.payload };
    case ActionType.FETCH_SNIPPETS_FAILURE:
      return { ...state, error: action.payload };
    // add cases for create, update, delete
    default:
      return state;
  }
};

export default snippetReducer;
