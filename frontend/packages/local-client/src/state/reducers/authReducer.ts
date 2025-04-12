// src/redux/reducers/authReducer.ts
import { Action } from "../actions";
import { ActionType } from "../action-types";

const token = localStorage.getItem("access_token");
const userId = localStorage.getItem("userId");

export interface AuthState {
  isAuthenticated: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  user?: any;
  userId?: string;
  token?: string;
  error?: string;
}

const initialState: AuthState = {
  isAuthenticated: token ? true : false,
  token: token ? token : undefined,
  userId: userId ? userId : undefined,
};

const authReducer = (state = initialState, action: Action): AuthState => {
  switch (action.type) {
    case ActionType.LOGIN_SUCCESS:
      return {
        ...state,
        isAuthenticated: true,
        user: action.payload.user,
        token: action.payload.token,
        userId: action.payload.userId,
      };
    case ActionType.LOGIN_FAILURE:
      return { ...state, isAuthenticated: false, error: action.payload };
    case ActionType.LOGOUT:
      return {
        isAuthenticated: false,
        user: undefined,
        token: undefined,
        error: undefined,
        userId: undefined,
      };
    default:
      return state;
  }
};

export default authReducer;
