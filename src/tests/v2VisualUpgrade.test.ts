import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  getItemVisualGlyph,
  getMissionVisualCue,
  getStationVisualSpec,
  STATION_VISUAL_SPECS,
} from '../heritage/shared/visuals/heritageVisualRegistry';
import { HUE03_REFERENCE_ASSETS } from '../heritage/stations/HUE_03/station.config';

const ROOT = process.cwd();

test('V2 Visual Upgrade: Exact chibi duo PNG and all generated V2 station/hero assets exist on disk', () => {
  const requiredPublicAssets = [
    '/assets/aistudio/_Pngtree_cute_chibi_school_boy_and_24333656_2ee538e2.png',
    '/assets/heritage/hue_01/artifacts/primitive_artifacts_plate.jpg',
    '/assets/environments/fpt-school-hue/school-entrance.webp',
    '/assets/environments/fpt-school-hue/library-main.webp',
    '/assets/heritage/hue_01/stamp/nha_khao_co_nhi_seal.jpg',
    ...Object.values(HUE03_REFERENCE_ASSETS).filter((v) => v.startsWith('/assets/')),
  ];

  for (const rel of requiredPublicAssets) {
    const abs = path.join(ROOT, 'public', rel.replace(/^\//, ''));
    assert.equal(fs.existsSync(abs), true, `Missing public asset: ${rel}`);
    const stat = fs.statSync(abs);
    assert.ok(stat.size > 1000, `Asset appears empty or corrupt: ${rel}`);
  }

  const requiredSrcImages = [
    'src/assets/images/vietnam_heritage_hero_v2_1796725436901.jpg',
    'src/assets/images/hue03_dai_noi_aerial_v2_1796725438770.jpg',
    'src/assets/images/hue04_archive_gallery_v2_1796725439381.jpg',
    'src/assets/images/hue05_lang_sinh_workshop_v2_1796725440623.jpg',
    'src/assets/images/hue06_nha_ruong_cultural_v2_1796725441123.jpg',
    'src/assets/images/hue07_hue_nature_vista_v2_1796725440972.jpg',
  ];

  for (const rel of requiredSrcImages) {
    const abs = path.join(ROOT, rel);
    assert.equal(fs.existsSync(abs), true, `Missing V2 generated asset: ${rel}`);
  }
});

test('V2 Visual Registry: All 8 Hue stations and HUE-05..08 missions resolve concrete visual cues', () => {
  for (let i = 1; i <= 8; i += 1) {
    const id = `HUE-0${i}`;
    assert.ok(STATION_VISUAL_SPECS[id], `Missing station visual spec for ${id}`);
    const spec = getStationVisualSpec(id);
    assert.equal(spec.stationId, id);
    assert.ok(spec.badgeLabel.length > 3);
    assert.ok(spec.primaryColor.startsWith('#'));
  }

  const sampleMissions = [
    'H05_M01',
    'H05_M02',
    'H05_M03',
    'H06_M02',
    'H06_M03',
    'H07_M01',
    'H07_M04',
    'H08_M01',
    'H08_M06',
  ];
  for (const mid of sampleMissions) {
    const cue = getMissionVisualCue(mid);
    assert.equal(cue.missionId, mid);
    assert.ok(cue.highlights.length >= 2, `Expected highlights for ${mid}`);
  }
});

test('V2 Visual Registry: Item glyph classifier maps domain terms accurately', () => {
  assert.equal(getItemVisualGlyph('Tranh Làng Sình', 'Mộc bản giấy dó'), 'WOODBLOCK_PRINT');
  assert.equal(getItemVisualGlyph('Đàn tranh 16 dây', 'Nhạc cụ dây gảy'), 'ZITHER_DAN_TRANH');
  assert.equal(getItemVisualGlyph('Vườn quốc gia Bạch Mã', 'Địa hình núi cao'), 'MOUNTAIN_PEAK');
  assert.equal(getItemVisualGlyph('Đầm phá Tam Giang', 'Thủy sản nước lợ'), 'LAGOON_WAVE');
  assert.equal(getItemVisualGlyph('Đô thị di sản xanh', 'Quy hoạch bền vững'), 'HERITAGE_CITYSCAPE');
});
