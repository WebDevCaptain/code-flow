import { ActionType } from "../action-types";
import { Action } from "../actions";

export type ProgrammingLanguage = "python" | "javascript";

export interface Snippet {
  _id: string;
  title: string;
  content: string;
  language: ProgrammingLanguage;
  ownerId: string;
  isPublic: boolean;
  collaborators: {
    username: string;
    _id: string;
  }[];
}

export interface SnippetState {
  snippets: Snippet[];
  currentSnippet?: Snippet;
  error?: string;
  totalCount?: number;
}

const initialState: SnippetState = {
  snippets: [],
};

const snippetReducer = (state = initialState, action: Action): SnippetState => {
  switch (action.type) {
    case ActionType.FETCH_SNIPPETS_SUCCESS:
      return {
        ...state,
        snippets: [
          ...state.snippets,
          ...action.payload.snippets.filter(
            (snippet) =>
              !state.snippets.some(
                (existingSnippet) => existingSnippet._id === snippet._id,
              ),
          ),
        ],
        totalCount: action.payload.totalCount,
      };

    case ActionType.FETCH_SNIPPETS_RESET:
      return {
        ...state,
        snippets: action.payload.snippets,
        totalCount: action.payload.totalCount,
      };

    case ActionType.FETCH_SNIPPETS_FAILURE:
      return { ...state, error: action.payload };

    case ActionType.FETCH_SNIPPET_SUCCESS:
      return { ...state, currentSnippet: action.payload };

    case ActionType.FETCH_SNIPPET_FAILURE:
      return { ...state, error: action.payload };

    case ActionType.ADD_COLLABORATOR_SUCCESS:
      return {
        ...state,
        currentSnippet: action.payload,
      };

    case ActionType.REMOVE_COLLABORATOR_SUCCESS:
      return {
        ...state,
        currentSnippet: action.payload,
      };

    default:
      return state;
  }
};

export default snippetReducer;
