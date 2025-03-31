import { ThunkDispatch } from "redux-thunk";
import { Action } from "redux";
import { RootState } from "./reducers";

export type AppDispatch = ThunkDispatch<RootState, void, Action>;
