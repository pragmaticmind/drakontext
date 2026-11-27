// Type declarations for the drakon-text ESM entry point.
import DrakonText from "./drakon-text.js";

export type Diagnostic = DrakonText.Diagnostic;
export type StyleProps = DrakonText.StyleProps;
export type IconId = DrakonText.IconId;
export type BranchId = DrakonText.BranchId;
export type IconBase = DrakonText.IconBase;
export type ActionIcon = DrakonText.ActionIcon;
export type CommentIcon = DrakonText.CommentIcon;
export type ShelfIcon = DrakonText.ShelfIcon;
export type InputOutputIcon = DrakonText.InputOutputIcon;
export type SimpleInputOutputIcon = DrakonText.SimpleInputOutputIcon;
export type InsertionIcon = DrakonText.InsertionIcon;
export type AddressIcon = DrakonText.AddressIcon;
export type QuestionIcon = DrakonText.QuestionIcon;
export type SelectIcon = DrakonText.SelectIcon;
export type CaseIcon = DrakonText.CaseIcon;
export type LoopBeginIcon = DrakonText.LoopBeginIcon;
export type LoopEndIcon = DrakonText.LoopEndIcon;
export type EndIcon = DrakonText.EndIcon;
export type Icon = DrakonText.Icon;
export type IconType = DrakonText.IconType;
export type Branch = DrakonText.Branch;
export type Alignment = DrakonText.Alignment;
export type Layout = DrakonText.Layout;
export type Model = DrakonText.Model;
export type ParseInfo = DrakonText.ParseInfo;
export type ParseResult = DrakonText.ParseResult;
export type DrakonwidgetItem = DrakonText.DrakonwidgetItem;
export type DrakonwidgetDiagram = DrakonText.DrakonwidgetDiagram;

export declare const parse: typeof DrakonText.parse;
export declare const toDrakonwidget: typeof DrakonText.toDrakonwidget;
export default DrakonText;
