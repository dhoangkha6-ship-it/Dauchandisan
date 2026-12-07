import { BookOpen, Compass, Lock, ScrollText, Sparkles, X } from 'lucide-react';
import { computeLibraryDepthZ } from './LibraryCollisionMap';
import {
  LIBRARY_LANDMARKS,
  LIBRARY_SCENE_METADATA,
  LIBRARY_SECONDARY_OBJECTS,
  type LibrarySecondaryObjectConfig,
} from './LibrarySceneConfig';

export interface LibraryInteractiveObjectsProps {
  nearObjectId: LibrarySecondaryObjectConfig['id'] | null;
  passportReceived: boolean;
  worldMapUnlocked: boolean;
  reducedMotion: boolean;
  onSelectSecondaryObject: (obj: LibrarySecondaryObjectConfig) => void;
  onSelectPassportDesk: () => void;
  activeObjectModal: LibrarySecondaryObjectConfig | null;
  onCloseObjectModal: () => void;
  onOpenPassportFromModal?: () => void;
  onOpenWorldMapFromModal?: () => void;
}

/**
 * Layer 04 – Interactive Library Furniture & 6-Zone Discovery Props (Sections 6, 19 & 20).
 * - Khu vực B: Kho sách di sản (`heritage_bookshelf`)
 * - Khu vực C: Bàn đọc sách (`library-table-prop.png` with live Y-sorting)
 * - Khu vực D: Quầy quản thủ (`library-desk-prop.png` with live Y-sorting)
 * - Khu vực E: Cuốn Hộ chiếu Di sản mẫu đặt trực tiếp trên quầy quản thủ
 * - Khu vực F: Góc bản đồ khám phá (mở Bản đồ Việt Nam sau khi worldMapUnlocked, không nút lớn cố định)
 */
export function LibraryInteractiveObjects({
  nearObjectId,
  passportReceived,
  worldMapUnlocked,
  reducedMotion,
  onSelectSecondaryObject,
  onSelectPassportDesk,
  activeObjectModal,
  onCloseObjectModal,
  onOpenPassportFromModal,
  onOpenWorldMapFromModal,
}: LibraryInteractiveObjectsProps) {
  const deskDepthZ = computeLibraryDepthZ(LIBRARY_LANDMARKS.passportDesk.y);
  const tableDepthZ = computeLibraryDepthZ(LIBRARY_LANDMARKS.readingTable.y);

  const bookshelfObj = LIBRARY_SECONDARY_OBJECTS.find((o) => o.id === 'heritage_bookshelf')!;
  const readingTableObj = LIBRARY_SECONDARY_OBJECTS.find((o) => o.id === 'reading_table')!;
  const introStandObj = LIBRARY_SECONDARY_OBJECTS.find((o) => o.id === 'vietnam_intro_stand')!;

  return (
    <>
      {/* LAYER 04A: Khu vực D – Passport Reception Counter Desk + Khu vực E Sample Passport Prop */}
      <div
        data-testid="library-prop-desk"
        data-depth-z={deskDepthZ}
        style={{
          left: `${LIBRARY_LANDMARKS.passportDesk.x}%`,
          top: `${LIBRARY_LANDMARKS.passportDesk.y}%`,
          zIndex: deskDepthZ,
          transform: 'translate(-50%, -86%)',
        }}
        className="pointer-events-none absolute w-[22%] min-w-[165px] max-w-[300px] select-none"
      >
        {/* Ground contact shadow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[2%] left-1/2 h-5 w-[86%] -translate-x-1/2 rounded-[100%]"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(44,26,10,0.42) 0%, rgba(44,26,10,0.12) 60%, transparent 82%)',
          }}
        />
        <img
          src={LIBRARY_SCENE_METADATA.assets.deskProp}
          alt="Quầy quản thủ thư viện"
          draggable={false}
          className="pointer-events-none relative w-full h-auto object-contain drop-shadow-[0_8px_14px_rgba(32,19,6,0.24)]"
        />

        {/* Khu vực E: Miniature Heritage Passport Book resting naturally on the reception counter */}
        <button
          type="button"
          data-testid="library-desk-passport-prop"
          onClick={(e) => {
            e.stopPropagation();
            onSelectPassportDesk();
          }}
          aria-label={
            passportReceived
              ? 'Xem lại Hộ chiếu Di sản tại quầy'
              : 'Hộ chiếu Di sản đặt trên quầy quản thủ'
          }
          title={passportReceived ? 'Hộ chiếu Di sản' : 'Hộ chiếu Di sản đang chờ em'}
          className="pointer-events-auto group absolute top-[34%] left-[24%] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center cursor-pointer focus:outline-none"
        >
          <span
            className={`relative flex h-7 w-5 items-center justify-center rounded-[4px] border border-[#e3b95c] bg-gradient-to-br from-[#1f5c45] to-[#12382a] shadow-[0_4px_10px_rgba(16,38,28,0.45)] transition-transform group-hover:scale-115 sm:h-8 sm:w-6 ${
              !passportReceived && !reducedMotion ? 'lib-passport-glint' : ''
            }`}
          >
            <span
              aria-hidden="true"
              className="h-3 w-2.5 rounded-[2px] border border-[#f2ca6b]/85 bg-[#f2ca6b]/20"
            />
            {!passportReceived && (
              <Sparkles
                aria-hidden="true"
                className="absolute -top-2 -right-2 h-3 w-3 text-[#f6c445] drop-shadow-xs"
              />
            )}
          </span>
        </button>

        {/* Subtle desk interaction strip below librarian's upper body */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectPassportDesk();
          }}
          aria-label="Quầy hộ chiếu"
          className="pointer-events-auto group absolute inset-x-0 bottom-0 top-[46%] flex items-end justify-center cursor-pointer focus:outline-none"
        >
          <span className="-mb-2 whitespace-nowrap rounded-lg border border-[#c69d54] bg-[#fffaf0]/95 px-2.5 py-0.5 text-[10px] font-extrabold text-[#4e3310] shadow-sm transition group-hover:border-[#9a5f14] group-hover:bg-[#fff4d6]">
            Quầy hộ chiếu
          </span>
        </button>
      </div>

      {/* LAYER 04B: Khu vực C – Wooden Reading Table Prop (Live Y-sorting! Player walks BEHIND and IN FRONT) */}
      <div
        data-testid="library-prop-table"
        data-depth-z={tableDepthZ}
        style={{
          left: `${LIBRARY_LANDMARKS.readingTable.x}%`,
          top: `${LIBRARY_LANDMARKS.readingTable.y}%`,
          zIndex: tableDepthZ,
          transform: 'translate(-50%, -84%)',
        }}
        className="absolute w-[18%] min-w-[138px] max-w-[245px] select-none"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[2%] left-1/2 h-5 w-[84%] -translate-x-1/2 rounded-[100%]"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(44,26,10,0.38) 0%, rgba(44,26,10,0.1) 60%, transparent 82%)',
          }}
        />
        <button
          type="button"
          data-testid="library-object-reading-table"
          onClick={(e) => {
            e.stopPropagation();
            onSelectSecondaryObject(readingTableObj);
          }}
          aria-label="Bàn đọc sách"
          className="group relative block w-full cursor-pointer focus:outline-none"
        >
          <img
            src={LIBRARY_SCENE_METADATA.assets.tableProp}
            alt="Bàn đọc sách"
            draggable={false}
            className="relative w-full h-auto object-contain drop-shadow-[0_8px_12px_rgba(32,19,6,0.22)] transition group-hover:brightness-105"
          />
          <span
            className={`pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg border px-2 py-0.5 text-[10px] font-extrabold shadow-sm transition ${
              nearObjectId === 'reading_table'
                ? 'border-[#b97719] bg-[#fff5d4] text-[#5e2d06] opacity-100 scale-105'
                : 'border-[#d3b680] bg-[#fffaf0]/90 text-[#5c431f] opacity-85 group-hover:opacity-100'
            }`}
          >
            {nearObjectId === 'reading_table' ? 'Bàn đọc sách [E]' : 'Bàn đọc sách'}
          </span>
        </button>
      </div>

      {/* LAYER 04C: Khu vực B – Heritage Bookshelf Discovery Point (Kho sách di sản) */}
      <button
        type="button"
        data-testid="library-object-bookshelf"
        onClick={(e) => {
          e.stopPropagation();
          onSelectSecondaryObject(bookshelfObj);
        }}
        style={{
          left: `${bookshelfObj.anchor.x}%`,
          top: `${bookshelfObj.anchor.y}%`,
          zIndex: 42,
        }}
        className={`absolute -translate-x-1/2 -translate-y-full inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-extrabold shadow-sm transition hover:scale-105 cursor-pointer ${
          nearObjectId === 'heritage_bookshelf'
            ? 'border-[#b97719] bg-[#fff6d6] text-[#5c2c06]'
            : 'border-[#cfb27c] bg-[#fffaf0]/92 text-[#4e3818]'
        }`}
      >
        <BookOpen className="h-3.5 w-3.5 text-heritage-green" aria-hidden="true" />
        <span>
          {nearObjectId === 'heritage_bookshelf' ? `${bookshelfObj.label} [E]` : bookshelfObj.label}
        </span>
      </button>

      {/* LAYER 04D: Khu vực F – Discovery Map Corner (Natural In-World Map Entry once unlocked, Section 20) */}
      <button
        type="button"
        data-testid="library-object-intro-stand"
        data-unlocked={worldMapUnlocked ? 'true' : 'false'}
        onClick={(e) => {
          e.stopPropagation();
          onSelectSecondaryObject(introStandObj);
        }}
        style={{
          left: `${introStandObj.anchor.x}%`,
          top: `${introStandObj.anchor.y}%`,
          zIndex: 44,
        }}
        className={`absolute -translate-x-1/2 -translate-y-full inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-extrabold shadow-sm transition hover:scale-105 cursor-pointer ${
          worldMapUnlocked
            ? nearObjectId === 'vietnam_intro_stand'
              ? 'border-[#a85509] bg-[#fef3c7] text-[#4c2205] shadow-[0_0_16px_2px_rgba(245,180,60,0.5)]'
              : 'border-[#c98b2c] bg-[#fff8e2]/96 text-[#572c08] shadow-[0_4px_14px_rgba(180,115,24,0.28)]'
            : nearObjectId === 'vietnam_intro_stand'
              ? 'border-[#b97719] bg-[#fff6d6] text-[#5c2c06]'
              : 'border-[#cfb27c] bg-[#fffaf0]/92 text-[#4e3818]'
        }`}
      >
        <Compass
          className={`h-3.5 w-3.5 ${worldMapUnlocked ? 'text-heritage-green' : 'text-[#c77512]'}`}
          aria-hidden="true"
        />
        <span>
          {nearObjectId === 'vietnam_intro_stand'
            ? `${introStandObj.label} [E]`
            : introStandObj.label}
        </span>
        {worldMapUnlocked && !reducedMotion && (
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-[#e58a17] animate-pulse"
          />
        )}
      </button>

      {/* Compact Non-Intrusive Modal for Secondary Discovery Inspection */}
      {activeObjectModal ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeObjectModal.modalTitle}
          data-testid="library-object-modal"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseObjectModal();
          }}
          className="fixed inset-0 z-[125] flex items-center justify-center bg-[#15211a]/65 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border-2 border-[#c69d54] bg-[#fffaf0] p-5 shadow-[0_18px_40px_rgba(20,14,6,0.4)]">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e7f2ec] text-heritage-green">
                  {activeObjectModal.id === 'vietnam_intro_stand' ? (
                    <Compass className="h-4.5 w-4.5" aria-hidden="true" />
                  ) : (
                    <ScrollText className="h-4.5 w-4.5" aria-hidden="true" />
                  )}
                </span>
                <h3 className="font-display text-base font-extrabold text-[#1e392d]">
                  {activeObjectModal.modalTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={onCloseObjectModal}
                aria-label="Đóng thông tin"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#dcc38f] bg-[#faf0d9] text-[#5e441e] hover:bg-[#f0deb8] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#3c2d16]">
              {activeObjectModal.modalDescription}
            </p>
            <div className="mt-3 rounded-xl border border-[#e3d1a9] bg-[#f8efd9] px-3.5 py-2.5 text-xs leading-relaxed font-medium text-[#644b24]">
              {activeObjectModal.id === 'vietnam_intro_stand' && !worldMapUnlocked ? (
                <span className="flex items-start gap-1.5">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9a6318]" aria-hidden="true" />
                  <span>
                    Hãy đến gặp Quản thủ thư viện tại Quầy hộ chiếu để nhận Hộ chiếu Di sản và mở
                    khóa Bản đồ Khám phá Việt Nam nhé!
                  </span>
                </span>
              ) : (
                activeObjectModal.modalNote
              )}
            </div>

            <div className="mt-4 flex flex-wrap justify-end gap-2">
              {passportReceived && onOpenPassportFromModal && activeObjectModal.id === 'reading_table' ? (
                <button
                  type="button"
                  onClick={() => {
                    onCloseObjectModal();
                    onOpenPassportFromModal();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-heritage-green px-3.5 py-2 text-xs font-extrabold text-white hover:bg-heritage-green-light cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mở Hộ chiếu Di sản</span>
                </button>
              ) : null}

              {worldMapUnlocked &&
              onOpenWorldMapFromModal &&
              activeObjectModal.id === 'vietnam_intro_stand' ? (
                <button
                  type="button"
                  data-testid="library-corner-open-worldmap-btn"
                  onClick={() => {
                    onCloseObjectModal();
                    onOpenWorldMapFromModal();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#9a4706] bg-gradient-to-b from-[#ffbe33] to-[#e6750c] px-4 py-2 text-xs font-extrabold text-[#2b1403] shadow-[0_3px_0_#8a3e05] transition hover:brightness-105 cursor-pointer"
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mở Bản đồ Việt Nam</span>
                </button>
              ) : null}

              <button
                type="button"
                data-testid="library-object-modal-close"
                onClick={onCloseObjectModal}
                className="rounded-xl border border-[#cfa862] bg-white px-4 py-2 text-xs font-extrabold text-[#473214] hover:bg-[#f6ead0] cursor-pointer"
              >
                Đóng lại
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
