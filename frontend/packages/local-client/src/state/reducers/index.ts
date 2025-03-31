import { combineReducers } from "redux";
import cellsReducer from "./cellsReducer";
import bundlesReducer from "./bundlesReducer";
import authReducer from "./authReducer";
import snippetReducer from "./snippetReducer";

const reducers = combineReducers({
  cells: cellsReducer,
  bundles: bundlesReducer,
  auth: authReducer,
  snippet: snippetReducer,
});

export default reducers;

export type RootState = ReturnType<typeof reducers>;
