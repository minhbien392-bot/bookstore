import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Plus, Search, X, AlertCircle } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useToastStore } from '../stores/useToastStore';
import { getErrorMessage } from '../utils/format';

/**
 * Chuẩn hóa chuỗi tiếng Việt không dấu để lọc nhanh thân thiện hơn khi gõ.
 */
const normalizeText = (str) =>
  String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();

export default function SearchableCatalogSelect({
  label,
  entityLabel,
  endpoint,
  options = [],
  value,
  onChange,
  onItemCreated,
  placeholder = '-- Chọn --',
  maxLength = 150,
  hasBio = false,
}) {
  const showToast = useToastStore((s) => s.showToast);
  const triggerId = useId();
  const listboxId = useId();
  const quickNameId = useId();
  const quickBioId = useId();
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const searchInputRef = useRef(null);
  const quickNameRef = useRef(null);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickName, setQuickName] = useState('');
  const [quickBio, setQuickBio] = useState('');
  const [quickError, setQuickError] = useState('');
  const [savingQuick, setSavingQuick] = useState(false);

  const selectedOption = useMemo(
    () => options.find((opt) => Number(opt.Id) === Number(value)) || null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = normalizeText(searchTerm);
    if (!q) return options;
    return options.filter((opt) => normalizeText(opt.Name).includes(q));
  }, [options, searchTerm]);

  useEffect(() => {
    if (!dropdownOpen) {
      setActiveIndex(-1);
      return;
    }
    const idx = filteredOptions.findIndex((opt) => Number(opt.Id) === Number(value));
    setActiveIndex(idx >= 0 ? idx : filteredOptions.length > 0 ? 0 : -1);
  }, [dropdownOpen, filteredOptions, value]);

  // Đóng dropdown khi bấm ra ngoài vùng chọn
  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [dropdownOpen]);

  useEffect(() => {
    if (dropdownOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  }, [dropdownOpen]);

  useEffect(() => {
    if (quickAddOpen) {
      setTimeout(() => quickNameRef.current?.focus(), 0);
    }
  }, [quickAddOpen]);

  const handleOpenQuickAdd = (prefillName = '') => {
    setDropdownOpen(false);
    setQuickName(prefillName);
    setQuickBio('');
    setQuickError('');
    setQuickAddOpen(true);
  };

  const handleCloseQuickAdd = (restoreFocus = false) => {
    setQuickAddOpen(false);
    setQuickName('');
    setQuickBio('');
    setQuickError('');
    if (restoreFocus) {
      setTimeout(() => triggerRef.current?.focus(), 0);
    }
  };

  const handleSelectOption = (optionId) => {
    onChange?.(optionId);
    setDropdownOpen(false);
    setSearchTerm('');
    setTimeout(() => triggerRef.current?.focus(), 0);
  };

  const handleContainerKeyDown = (e) => {
    if (e.key === 'Escape' && (dropdownOpen || quickAddOpen)) {
      e.preventDefault();
      e.stopPropagation();
      if (dropdownOpen) {
        setDropdownOpen(false);
        setTimeout(() => triggerRef.current?.focus(), 0);
      } else if (quickAddOpen) {
        handleCloseQuickAdd(true);
      }
    }
  };

  const handleSaveQuickAdd = async () => {
    const trimmedName = quickName.trim();
    if (!trimmedName) {
      setQuickError(`Tên ${entityLabel} không được để trống`);
      return;
    }

    setSavingQuick(true);
    setQuickError('');
    try {
      const payload = { Name: trimmedName };
      if (hasBio && quickBio.trim()) {
        payload.Bio = quickBio.trim();
      }

      const { data: createdItem } = await axiosClient.post(endpoint, payload);
      onItemCreated?.(createdItem);
      onChange?.(createdItem.Id);
      showToast(`Đã thêm nhanh ${entityLabel} "${createdItem.Name}"`, 'success');
      setSearchTerm('');
      handleCloseQuickAdd();
    } catch (err) {
      setQuickError(getErrorMessage(err, `Không thể thêm ${entityLabel}`));
    } finally {
      setSavingQuick(false);
    }
  };

  const handleQuickKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      handleSaveQuickAdd();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      handleCloseQuickAdd(true);
    }
  };

  return (
    <div
      ref={containerRef}
      onKeyDown={handleContainerKeyDown}
      className="form-control space-y-1.5 relative"
    >
      <label htmlFor={triggerId} className="block text-xs font-semibold text-base-content">
        {label} *
      </label>

      <div className="flex items-center gap-2">
        <button
          ref={triggerRef}
          id={triggerId}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={dropdownOpen}
          aria-controls={dropdownOpen ? listboxId : undefined}
          onClick={() => {
            setQuickAddOpen(false);
            setDropdownOpen((prev) => !prev);
          }}
          className="btn btn-outline btn-sm h-9 flex-1 justify-between font-normal border-base-300 bg-base-100 hover:bg-base-200/60 hover:border-base-content/40 text-left min-w-0 rounded-xl"
        >
          <span className={`truncate ${selectedOption ? 'text-base-content' : 'text-[#5E574E]'}`}>
            {selectedOption ? selectedOption.Name : placeholder}
          </span>
          <ChevronDown
            className={`w-4 h-4 shrink-0 text-[#5E574E] transition-transform ${
              dropdownOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={() =>
            quickAddOpen ? handleCloseQuickAdd(true) : handleOpenQuickAdd(searchTerm.trim())
          }
          className={`btn btn-sm h-9 gap-1 shrink-0 rounded-xl ${
            quickAddOpen ? 'btn-ghost border border-base-300' : 'btn-outline btn-primary'
          }`}
        >
          {quickAddOpen ? (
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{quickAddOpen ? 'Đóng' : 'Thêm nhanh'}</span>
        </button>
      </div>

      {/* Dropdown tìm kiếm & chọn (neo nổi để không đẩy bố cục modal) */}
      {dropdownOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-30 border border-base-300 rounded-xl bg-base-100 shadow-xl p-2 space-y-2">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#5E574E]"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="text"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={dropdownOpen}
              aria-controls={listboxId}
              aria-activedescendant={
                activeIndex >= 0 && filteredOptions[activeIndex]
                  ? `${listboxId}-opt-${filteredOptions[activeIndex].Id}`
                  : undefined
              }
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setActiveIndex((prev) =>
                    filteredOptions.length === 0 ? -1 : (prev + 1) % filteredOptions.length
                  );
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setActiveIndex((prev) =>
                    filteredOptions.length === 0
                      ? -1
                      : prev <= 0
                      ? filteredOptions.length - 1
                      : prev - 1
                  );
                } else if (e.key === 'Enter') {
                  e.preventDefault();
                  e.stopPropagation();
                  if (activeIndex >= 0 && filteredOptions[activeIndex]) {
                    handleSelectOption(filteredOptions[activeIndex].Id);
                  } else if (filteredOptions.length === 1) {
                    handleSelectOption(filteredOptions[0].Id);
                  } else if (filteredOptions.length === 0 && searchTerm.trim()) {
                    handleOpenQuickAdd(searchTerm.trim());
                  }
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  e.stopPropagation();
                  setDropdownOpen(false);
                  setTimeout(() => triggerRef.current?.focus(), 0);
                }
              }}
              placeholder={`Gõ để lọc nhanh ${entityLabel}...`}
              className="input input-bordered input-xs w-full pl-8 pr-8 h-8 rounded-lg bg-base-200/50"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-6 min-h-6 inline-flex items-center justify-center text-[#5E574E] hover:text-base-content"
                aria-label="Xóa từ khóa lọc"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <ul
            id={listboxId}
            role="listbox"
            aria-label={`Danh sách ${entityLabel}`}
            className="max-h-44 overflow-y-auto divide-y divide-base-200/70"
          >
            {filteredOptions.length === 0 ? (
              <li className="py-2 px-2 text-xs text-[#5E574E] text-center">
                Không tìm thấy {entityLabel} phù hợp
              </li>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = Number(opt.Id) === Number(value);
                const isActive = idx === activeIndex;
                return (
                  <li
                    key={opt.Id}
                    id={`${listboxId}-opt-${opt.Id}`}
                    role="option"
                    aria-selected={isSelected}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectOption(opt.Id)}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={`w-full text-left px-2.5 py-2 text-sm rounded-lg flex items-center justify-between gap-2 transition-colors ${
                        isSelected
                          ? 'bg-[#E7F0EC] text-primary font-semibold'
                          : isActive
                          ? 'bg-base-200 text-base-content'
                          : 'hover:bg-base-200'
                      }`}
                    >
                      <span className="truncate">{opt.Name}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>

          <div className="pt-1 border-t border-base-200">
            <button
              type="button"
              onClick={() => handleOpenQuickAdd(searchTerm.trim())}
              className="btn btn-ghost btn-sm h-8 text-xs text-primary w-full justify-start gap-1.5 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              {searchTerm.trim()
                ? `Thêm nhanh "${searchTerm.trim()}"`
                : `Thêm nhanh ${entityLabel} mới`}
            </button>
          </div>
        </div>
      )}

      {/* Ô nhập nhanh ngay tại chỗ (không dùng thẻ form lồng nhau) */}
      {quickAddOpen && (
        <div className="border border-primary/30 bg-[#E7F0EC]/45 rounded-xl p-3 space-y-2.5">
          <div className="text-xs font-bold text-primary">
            Thêm nhanh {entityLabel} mới
          </div>

          {quickError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-800"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0 text-error" aria-hidden="true" />
              <span>{quickError}</span>
            </div>
          )}

          <div className="space-y-2">
            <div>
              <label htmlFor={quickNameId} className="sr-only">
                Tên {entityLabel}
              </label>
              <input
                id={quickNameId}
                ref={quickNameRef}
                type="text"
                maxLength={maxLength}
                value={quickName}
                onChange={(e) => {
                  setQuickName(e.target.value);
                  if (quickError) setQuickError('');
                }}
                onKeyDown={handleQuickKeyDown}
                placeholder={`Nhập tên ${entityLabel} *`}
                className="input input-bordered input-sm w-full bg-base-100 rounded-lg"
              />
            </div>

            {hasBio && (
              <div>
                <label htmlFor={quickBioId} className="sr-only">
                  Tiểu sử / ghi chú
                </label>
                <textarea
                  id={quickBioId}
                  rows={2}
                  value={quickBio}
                  onChange={(e) => setQuickBio(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.preventDefault();
                      e.stopPropagation();
                      handleCloseQuickAdd(true);
                    }
                  }}
                  placeholder="Tiểu sử / ghi chú (không bắt buộc)"
                  className="textarea textarea-bordered textarea-xs w-full bg-base-100 rounded-lg"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => handleCloseQuickAdd(true)}
              disabled={savingQuick}
              className="btn btn-ghost btn-sm h-8 rounded-lg text-xs"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleSaveQuickAdd}
              disabled={savingQuick}
              className="btn btn-primary btn-sm h-8 rounded-lg text-xs"
            >
              {savingQuick ? 'Đang lưu...' : 'Lưu & Chọn'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
