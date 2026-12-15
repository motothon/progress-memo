import { useCallback, useState } from "react";
import { registerWbsPasteRows } from "@/app/registerWbsPaste";
import type { Repository } from "@/app/repository";
import { deriveStatus } from "@/domain/deriveStatus";
import { DuplicateWbsError } from "@/domain/errors";
import { parseWbsPaste } from "@/domain/parseWbsPaste";
import type { DailyMemo, WbsItem } from "@/domain/types";
import { validateNewWbs, validateWbsFields } from "@/domain/validateWbs";
import {
  actualEnd,
  actualStart,
  currentPercent,
  updatedOn,
} from "@/domain/wbsProgress";
import { workStatusLabel } from "@/domain/workStatusLabel";
import "./WbsScreen.css";

export type WbsScreenProps = {
  repository: Repository;
  items: WbsItem[];
  memos: DailyMemo[];
  today: string;
  onItemsChanged: () => void;
};

type EditDraft = {
  no: string;
  name: string;
  assignee: string;
  plannedStart: string;
  plannedEnd: string;
};

const emptyAddForm = {
  no: "",
  name: "",
  assignee: "",
  plannedStart: "",
  plannedEnd: "",
};

export function WbsScreen({ repository, items, memos, today, onItemsChanged }: WbsScreenProps) {
  const [addForm, setAddForm] = useState(emptyAddForm);
  const [addError, setAddError] = useState<string | null>(null);
  const [editingNo, setEditingNo] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<EditDraft | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [pasteText, setPasteText] = useState("");
  const [pastePreview, setPastePreview] = useState<WbsItem[] | null>(null);
  const [pasteErrors, setPasteErrors] = useState<{ row: number; reason: string }[] | null>(null);

  const existingNos = items.map((i) => i.no);

  const resetPaste = useCallback(() => {
    setPasteText("");
    setPastePreview(null);
    setPasteErrors(null);
  }, []);

  const handleAdd = async (event: React.FormEvent) => {
    event.preventDefault();
    const validated = validateNewWbs(
      {
        no: addForm.no,
        name: addForm.name,
        assignee: addForm.assignee,
        plannedStart: addForm.plannedStart,
        plannedEnd: addForm.plannedEnd,
      },
      existingNos,
    );
    if (!validated.ok) {
      setAddError(validated.reason);
      return;
    }
    try {
      await repository.addWbs(validated.item);
      setAddForm(emptyAddForm);
      setAddError(null);
      onItemsChanged();
    } catch (error) {
      if (error instanceof DuplicateWbsError) {
        setAddError(`番号 ${error.wbsNo} は既に登録されています`);
        return;
      }
      throw error;
    }
  };

  const startEdit = (item: WbsItem) => {
    setEditingNo(item.no);
    setEditDraft({
      no: item.no,
      name: item.name,
      assignee: item.assignee,
      plannedStart: item.plannedStart ?? "",
      plannedEnd: item.plannedEnd ?? "",
    });
    setEditError(null);
  };

  const cancelEdit = () => {
    setEditingNo(null);
    setEditDraft(null);
    setEditError(null);
  };

  const saveEdit = async () => {
    if (!editDraft) {
      return;
    }
    const validated = validateWbsFields({
      no: editDraft.no,
      name: editDraft.name,
      assignee: editDraft.assignee,
      plannedStart: editDraft.plannedStart,
      plannedEnd: editDraft.plannedEnd,
    });
    if (!validated.ok) {
      setEditError(validated.reason);
      return;
    }
    await repository.updateWbs(validated.item);
    setEditingNo(null);
    setEditDraft(null);
    setEditError(null);
    onItemsChanged();
  };

  const handlePastePreview = () => {
    const result = parseWbsPaste(pasteText, existingNos);
    if (!result.ok) {
      setPastePreview(null);
      setPasteErrors(result.errors);
      return;
    }
    setPasteErrors(null);
    setPastePreview(result.items);
  };

  const handlePasteRegister = async () => {
    const rows = pastePreview ?? [];
    await registerWbsPasteRows(repository, rows);
    resetPaste();
    onItemsChanged();
  };

  const pasteDisabled = items.length > 0;

  return (
    <div className="wbs-screen" data-testid="wbs-screen">
      {pasteDisabled ? (
        <p className="wbs-paste-disabled" data-testid="wbs-paste-disabled">
          WBS が 1 件以上あるため、Excel からの一括登録は使えません。
        </p>
      ) : (
        <section className="wbs-paste" aria-label="Excel からの貼り付け登録">
          <h3>Excel から貼り付け（初期登録）</h3>
          <textarea
            aria-label="貼り付けテキスト"
            value={pasteText}
            onChange={(e) => {
              setPasteText(e.target.value);
              setPastePreview(null);
              setPasteErrors(null);
            }}
            rows={5}
          />
          <div className="wbs-paste-actions">
            <button type="button" onClick={handlePastePreview}>
              プレビュー
            </button>
            <button
              type="button"
              disabled={(pastePreview?.length ?? 0) < 1}
              onClick={() => void handlePasteRegister()}
            >
              登録
            </button>
          </div>
          {pasteErrors ? (
            <ul className="wbs-errors" data-testid="wbs-paste-errors">
              {pasteErrors.map((err) => (
                <li key={`${err.row}-${err.reason}`}>
                  {err.row}行目: {err.reason}
                </li>
              ))}
            </ul>
          ) : null}
          {pastePreview !== null && pastePreview.length > 0 ? (
            <p data-testid="wbs-paste-preview-count">{pastePreview.length} 件を登録できます</p>
          ) : null}
        </section>
      )}

      <section className="wbs-add" aria-label="作業の追加">
        <h3>作業の追加</h3>
        <form onSubmit={(e) => void handleAdd(e)}>
          <div className="wbs-form-grid">
            <label>
              番号
              <input
                value={addForm.no}
                onChange={(e) => setAddForm((f) => ({ ...f, no: e.target.value }))}
              />
            </label>
            <label>
              作業
              <input
                value={addForm.name}
                onChange={(e) => setAddForm((f) => ({ ...f, name: e.target.value }))}
              />
            </label>
            <label>
              担当
              <input
                value={addForm.assignee}
                onChange={(e) => setAddForm((f) => ({ ...f, assignee: e.target.value }))}
              />
            </label>
            <label>
              予定開始
              <input
                value={addForm.plannedStart}
                onChange={(e) => setAddForm((f) => ({ ...f, plannedStart: e.target.value }))}
              />
            </label>
            <label>
              予定終了
              <input
                value={addForm.plannedEnd}
                onChange={(e) => setAddForm((f) => ({ ...f, plannedEnd: e.target.value }))}
              />
            </label>
          </div>
          {addError ? (
            <p className="wbs-field-error" role="alert">
              {addError}
            </p>
          ) : null}
          <button type="submit">追加</button>
        </form>
      </section>

      <div className="wbs-table-wrap">
        <table className="wbs-table">
          <thead>
            <tr>
              <th>番号</th>
              <th>作業</th>
              <th>担当</th>
              <th>予定開始</th>
              <th>予定終了</th>
              <th>実績開始</th>
              <th>実績終了</th>
              <th>進捗(%)</th>
              <th>状態</th>
              <th>今日の更新</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const percent = currentPercent(item.no, memos, today);
              const status = deriveStatus(percent);
              const isEditing = editingNo === item.no;
              return (
                <tr key={item.no} data-testid={`wbs-row-${item.no}`}>
                  <td>{item.no}</td>
                  {isEditing && editDraft ? (
                    <>
                      <td>
                        <input
                          aria-label={`${item.no} 作業`}
                          value={editDraft.name}
                          onChange={(e) =>
                            setEditDraft((d) => (d ? { ...d, name: e.target.value } : d))
                          }
                        />
                      </td>
                      <td>
                        <input
                          aria-label={`${item.no} 担当`}
                          value={editDraft.assignee}
                          onChange={(e) =>
                            setEditDraft((d) => (d ? { ...d, assignee: e.target.value } : d))
                          }
                        />
                      </td>
                      <td>
                        <input
                          aria-label={`${item.no} 予定開始`}
                          value={editDraft.plannedStart}
                          onChange={(e) =>
                            setEditDraft((d) => (d ? { ...d, plannedStart: e.target.value } : d))
                          }
                        />
                      </td>
                      <td>
                        <input
                          aria-label={`${item.no} 予定終了`}
                          value={editDraft.plannedEnd}
                          onChange={(e) =>
                            setEditDraft((d) => (d ? { ...d, plannedEnd: e.target.value } : d))
                          }
                        />
                      </td>
                    </>
                  ) : (
                    <>
                      <td>{item.name}</td>
                      <td>{item.assignee}</td>
                      <td>{item.plannedStart ?? ""}</td>
                      <td>{item.plannedEnd ?? ""}</td>
                    </>
                  )}
                  <td>{actualStart(item.no, memos)}</td>
                  <td>{actualEnd(item.no, memos)}</td>
                  <td>{percent}</td>
                  <td>{workStatusLabel(status)}</td>
                  <td>
                    {updatedOn(item.no, memos, today) ? (
                      <span className="wbs-today-badge" data-testid={`wbs-today-${item.no}`}>
                        今日更新
                      </span>
                    ) : (
                      ""
                    )}
                  </td>
                  <td>
                    {isEditing ? (
                      <div className="wbs-edit-actions">
                        <button type="button" onClick={() => void saveEdit()}>
                          保存
                        </button>
                        <button type="button" onClick={cancelEdit}>
                          取消
                        </button>
                        {editError ? (
                          <span className="wbs-field-error" role="alert">
                            {editError}
                          </span>
                        ) : null}
                      </div>
                    ) : (
                      <button type="button" onClick={() => startEdit(item)}>
                        編集
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}