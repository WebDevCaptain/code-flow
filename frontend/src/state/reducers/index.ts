import { combineReducers } from "redux";
import authReducer from "./authReducer";
import snippetReducer from "./snippetReducer";

const reducers = combineReducers({
  auth: authReducer,
  snippet: snippetReducer,
});

export default reducers;

export type RootState = ReturnType<typeof reducers>;
