'use client';

import * as React from 'react';
import { Alert, Autocomplete, Box, Card, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Radio, RadioGroup, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import Button from '@/components/common/Button';
import { alpha, useColorScheme, useTheme } from '@mui/material/styles';
import type { ApexOptions } from 'apexcharts';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlined';
import ApexChart from '@/components/charts/ApexChart';
import { SCORE_METHOD_LABEL } from '@/components/assignment/SeriesPicker';
import AppPagination from '@/components/common/AppPagination';
import PageSkeleton from '@/components/common/PageSkeleton';
import type { EvaluationSeriesDto, SeriesTargetScoreDto } from '@/models';
import { listScores } from '@/services/evaluationSeriesService';
import { exportSeries, listSeries, type SeriesExportColumn } from '@/services/viewScoreService';
import { saveBlob } from '@/utils/studentImport';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { cacheSeries, cacheSeriesScores, selectViewScorePageCache } from '@/redux/slices/viewScoreSlice';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { errorMessage } from '@/utils/errorMessage';

const PASS = ACCENT.green;
const FAIL = ACCENT.red;

const ROWS_PER_PAGE = 10;
const average = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);

/**
 * Series tab of score/view-scores: pick a series (a group of round assignments,
 * e.g. 1 series = 4 rounds), then see the class average per round (the one chart)
 * and every target's score in each round plus the series total.
 */
export default function SeriesScoresPanel({ exportOpen, onExportClose }: { exportOpen: boolean; onExportClose: () => void }) {
  const theme = useTheme();
  const { mode, systemMode } = useColorScheme();
  const dark = (mode === 'system' ? systemMode : mode) === 'dark';
  // series list and per-series scores live in redux — coming back to the page shows them at once
  const dispatch = useAppDispatch();
  const { series: cachedSeries, seriesScores: scores } = useAppSelector(selectViewScorePageCache);
  const series = cachedSeries ?? [];
  const [seriesError, setSeriesError] = React.useState('');
  const [selectedId, setSelectedId] = React.useState('');
  const fetchedScores = React.useRef(new Set<string>());
  const [scoresError, setScoresError] = React.useState('');
  const [exporting, setExporting] = React.useState(false);
  const [exportError, setExportError] = React.useState('');
  const [pageState, setPageState] = React.useState({ key: '', page: 0 });

  // real data: the series list (GET /view-score/series)
  React.useEffect(() => {
    let active = true;
    listSeries()
      .then((items) => { if (active) { dispatch(cacheSeries(items)); setSeriesError(''); } })
      .catch((err: unknown) => { if (active) setSeriesError(errorMessage(err, 'โหลดชุดการประเมินไม่สำเร็จ')); });
    return () => { active = false; };
  }, [dispatch]);

  const list = series;
  // one picker, its options grouped by course (a course may have several series)
  const byCourse = Array.from(list.reduce((map, s) => map.set(s.course.id, [...(map.get(s.course.id) ?? []), s]), new Map<string, EvaluationSeriesDto[]>()).values())
    .sort((a, b) => (a[0].course.code ?? '').localeCompare(b[0].course.code ?? ''));
  const current = list.find((s) => s.id === selectedId) ?? byCourse[0]?.[0];

  // real data: per-round scores of the selected series (GET /evaluation-series/:id/scores) —
  // fetched once per visit of the page; a cached copy shows meanwhile
  const currentId = current?.id;
  React.useEffect(() => {
    if (!currentId || fetchedScores.current.has(currentId)) return;
    fetchedScores.current.add(currentId);
    listScores(currentId)
      .then((items) => { dispatch(cacheSeriesScores({ id: currentId, items })); setScoresError(''); })
      .catch((err: unknown) => { fetchedScores.current.delete(currentId); setScoresError(errorMessage(err, 'โหลดคะแนนรายครั้งไม่สำเร็จ')); });
  }, [currentId, dispatch]);

  const targets = current ? scores[current.id] : undefined;
  // targets of any series, for the export dialog (cache, or GET /evaluation-series/:id/scores)
  const loadTargets = React.useCallback(async (id: string): Promise<SeriesTargetScoreDto[]> => {
    if (scores[id]) return scores[id];
    const items = await listScores(id);
    fetchedScores.current.add(id);
    dispatch(cacheSeriesScores({ id, items }));
    return items;
  }, [dispatch, scores]);
  const sortedTargets = [...(targets ?? [])].sort((a, b) => (b.total_percent ?? -1) - (a.total_percent ?? -1));
  const tableKey = currentId ?? '';
  const tablePage = pageState.key === tableKey ? Math.min(pageState.page, Math.max(0, Math.ceil(sortedTargets.length / ROWS_PER_PAGE) - 1)) : 0;
  const setTablePage = (page: number) => setPageState({ key: tableKey, page });
  const pagedTargets = sortedTargets.slice(tablePage * ROWS_PER_PAGE, (tablePage + 1) * ROWS_PER_PAGE);
  const roundCount = Math.max(current?.total_rounds ?? 0, ...(targets ?? []).map((t) => t.rounds.length));
  const roundAverages = Array.from({ length: roundCount }, (_, i) => average((targets ?? []).flatMap((t) => (t.rounds[i]?.score_percent == null ? [] : [t.rounds[i].score_percent as number]))));

  const chartOptions = React.useMemo<ApexOptions>(() => ({
    chart: { type: 'bar', background: 'transparent', fontFamily: theme.typography.fontFamily ?? 'inherit', toolbar: { show: false }, zoom: { enabled: false } },
    colors: [dark ? '#8B5CF6' : ACCENT.violet],
    plotOptions: { bar: { columnWidth: '46%', borderRadius: 5, borderRadiusApplication: 'end', dataLabels: { position: 'top' } } },
    dataLabels: { enabled: true, offsetY: -20, formatter: (v) => (v == null ? '' : Number(v).toFixed(1)), style: { colors: [dark ? '#E2E8F0' : '#334155'], fontSize: '12px', fontWeight: 600 } },
    grid: { borderColor: dark ? '#273449' : '#E2E8F0', strokeDashArray: 5, padding: { top: 12 } },
    xaxis: { categories: roundAverages.map((_, i) => `รอบ ${i + 1}`), labels: { style: { colors: dark ? '#94A3B8' : '#64748B', fontSize: '12px' } }, axisBorder: { show: false }, axisTicks: { show: false } },
    yaxis: { min: 0, max: 100, tickAmount: 4, labels: { formatter: (v) => `${Math.round(v)}`, style: { colors: dark ? '#94A3B8' : '#64748B', fontSize: '10px' } } },
    tooltip: { theme: dark ? 'dark' : 'light', y: { formatter: (v) => (v == null ? 'ยังไม่ประเมิน' : `เฉลี่ย ${Number(v).toFixed(1)}%`) } },
    noData: { text: 'ยังไม่มีคะแนน' },
    theme: { mode: dark ? 'dark' : 'light' },
  }), [dark, roundAverages, theme.typography.fontFamily]);

  // first load of this tab (series list, then the first series' scores): skeleton, like a page load
  const firstLoad = (cachedSeries === null && !seriesError)
    || (Boolean(current) && !targets && !scoresError && Object.keys(scores).length === 0);
  return (
    <Stack spacing={2.5}>
      {firstLoad ? <PageSkeleton variant="dashboard" header={false} label="กำลังโหลดชุดการประเมิน" /> : (<>
      {seriesError && <Alert severity="error">{seriesError}</Alert>}

      {list.length ? (
        <Card sx={(t) => ({ ...softCard(t), borderRadius: 2, p: { xs: 2, sm: 2.5 } })}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'center' } }}>
            <SeriesPicker groups={byCourse} value={current?.id ?? ''} onChange={(id) => { setSelectedId(id); }} sx={{ minWidth: { md: 380 } }} testId="series-scores-series-input" />
            {current && (
              <Stack direction="row" spacing={2.5} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary">ประเมินแล้ว</Typography>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Stack direction="row" spacing={0.4}>{Array.from({ length: current.total_rounds ?? current.round_count }, (_, i) => <Box key={i} sx={{ width: 18, height: 6, borderRadius: 99, bgcolor: i < current.round_count ? ACCENT.violet : alpha(ACCENT.violet, 0.15) }} />)}</Stack>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{current.round_count}/{current.total_rounds ?? '—'} รอบ</Typography>
                  </Stack>
                </Box>
                <Box><Typography variant="caption" color="text.secondary">คิดคะแนนรวมแบบ</Typography><Typography variant="body2" sx={{ fontWeight: 600 }}>{SCORE_METHOD_LABEL[current.score_method] ?? current.score_method}</Typography></Box>
              </Stack>
            )}
          </Stack>
        </Card>
      ) : (
        <Card sx={(t) => ({ ...softCard(t), borderRadius: 2, py: 6, textAlign: 'center' })}><Typography color="text.secondary">ยังไม่มีชุดการประเมิน · งานที่ไม่อยู่ในชุดดูได้ที่แท็บภาพรวมงานประเมิน</Typography></Card>
      )}

      {current && (
        <>
          {scoresError && <Alert severity="error">{scoresError}</Alert>}
          {/* one chart: is the class improving round by round? */}
          <Card sx={(t) => ({ ...softCard(t), borderRadius: 2, p: { xs: 2, sm: 2.5 } })}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>คะแนนเฉลี่ยแต่ละรอบ</Typography>
            <Typography variant="body2" color="text.secondary">{current.name} · เฉลี่ยจากผู้ถูกประเมินทุกคนที่มีคะแนนในรอบนั้น</Typography>
            <ApexChart type="bar" options={chartOptions} series={[{ name: 'คะแนนเฉลี่ย', data: roundAverages.map((v) => (v == null ? null : Math.round(v * 10) / 10)) }]} height={260} width="100%" />
          </Card>

          {/* everyone × every round */}
          <Card sx={(t) => ({ ...softCard(t), borderRadius: 2, p: { xs: 2, sm: 2.5 } })}>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} sx={{ justifyContent: 'space-between', alignItems: { md: 'flex-end' }, mb: 2 }}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>คะแนนแต่ละรอบ</Typography>
                <Typography variant="body2" color="text.secondary">เรียงจากคะแนนรวมสูงไปต่ำ · คะแนนรวมคิดแบบ{SCORE_METHOD_LABEL[current.score_method] ?? current.score_method}</Typography>
              </Box>
              <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }}>
                <LegendDot color={PASS} label="ผ่านเกณฑ์" />
                <LegendDot color={FAIL} label="ไม่ผ่านเกณฑ์" />
                <Typography variant="caption" color="text.secondary">— ยังไม่ประเมิน</Typography>
              </Stack>
            </Stack>

            {!targets ? (
              <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>{scoresError ? 'โหลดคะแนนไม่สำเร็จ' : 'กำลังโหลดคะแนน…'}</Typography>
            ) : !sortedTargets.length ? (
              <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>ยังไม่มีผู้ถูกประเมินในชุดนี้</Typography>
            ) : (
              <>
                <Box sx={{ overflowX: 'auto' }}>
                  <Table size="small" data-testid="series-scores-table" sx={{ minWidth: 520 + roundCount * 80, '& th, & td': { borderColor: 'divider' } }}>
                    <TableHead>
                      <TableRow sx={(t) => ({ '& th': { bgcolor: alpha(t.palette.primary.main, 0.06), color: t.palette.primary.main, fontWeight: 600, py: 1.25 } })}>
                        <TableCell sx={{ pl: 2, borderTopLeftRadius: 8 }}>ผู้ถูกประเมิน</TableCell>
                        {Array.from({ length: roundCount }, (_, i) => <TableCell key={i} align="center">รอบ {i + 1}</TableCell>)}
                        <TableCell align="center">คะแนนรวม</TableCell>
                        <TableCell align="center" sx={{ pr: 2, borderTopRightRadius: 8 }}>ความคืบหน้า</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {pagedTargets.map((row) => {
                        const tone = row.target_type === 'group' ? ACCENT.violet : ACCENT.blue;
                        return (
                          <TableRow key={row.target_id} hover data-testid="series-scores-row" sx={{ '& td': { py: 1.5 } }}>
                            <TableCell sx={{ pl: 2 }}>
                              <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
                                <Box sx={{ width: 34, height: 34, flexShrink: 0, borderRadius: 1.5, display: 'grid', placeItems: 'center', bgcolor: alpha(tone, 0.1), color: tone }}>{row.target_type === 'group' ? <GroupsOutlinedIcon sx={{ fontSize: 19 }} /> : <PersonOutlineIcon sx={{ fontSize: 19 }} />}</Box>
                                <Box sx={{ minWidth: 0 }}>
                                  <Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>{row.target_name ?? '—'}</Typography>
                                  <Typography variant="caption" color="text.secondary">{row.target_type === 'group' ? 'กลุ่ม' : `รายบุคคล · ${row.target_code ?? ''}`}</Typography>
                                </Box>
                              </Stack>
                            </TableCell>
                            {Array.from({ length: roundCount }, (_, i) => <TableCell key={i} align="center"><RoundScore round={row.rounds[i]} /></TableCell>)}
                            <TableCell align="center"><Typography sx={{ fontWeight: 700, fontSize: 16, fontVariantNumeric: 'tabular-nums', color: ACCENT.violet }}>{row.total_percent == null ? '—' : row.total_percent.toFixed(1)}</Typography></TableCell>
                            <TableCell align="center" sx={{ pr: 2 }}>
                              <Stack spacing={0.5} sx={{ alignItems: 'center' }}>
                                <Stack direction="row" spacing={0.4}>{Array.from({ length: row.total_rounds }, (_, i) => <Box key={i} sx={{ width: 14, height: 5, borderRadius: 99, bgcolor: row.rounds[i]?.score_percent != null ? ACCENT.violet : alpha(ACCENT.violet, 0.18) }} />)}</Stack>
                                <Typography variant="caption" color="text.secondary">{row.graded_rounds}/{row.total_rounds} รอบ</Typography>
                              </Stack>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </Box>
                {sortedTargets.length > 0 && (
                  <Box sx={{ mt: 2 }}><AppPagination page={tablePage + 1} pageSize={ROWS_PER_PAGE} total={sortedTargets.length} onPageChange={(next) => setTablePage(next - 1)} /></Box>
                )}
              </>
            )}
          </Card>
        </>
      )}

      </>)}

      <SeriesExportDialog
        open={exportOpen}
        onClose={onExportClose}
        groups={byCourse}
        initialSeriesId={current?.id ?? ''}
        loadTargets={loadTargets}
        exporting={exporting}
        error={exportError}
        onExport={async (series, targetIds, columns) => {
          setExporting(true);
          setExportError('');
          try {
            const blob = await exportSeries(series.id, { target_ids: targetIds, columns });
            saveBlob(blob, `series-${series.code}-${new Date().toISOString().slice(0, 10)}.xlsx`);
            onExportClose();
          } catch (err) {
            setExportError(errorMessage(err, 'ส่งออกไฟล์ไม่สำเร็จ'));
          } finally {
            setExporting(false);
          }
        }}
      />
    </Stack>
  );
}

const SERIES_COLUMNS: { value: SeriesExportColumn; label: string; hint: string }[] = [
  { value: 'target', label: 'ข้อมูลผู้ถูกประเมิน', hint: 'ประเภท · รหัส' },
  { value: 'rounds', label: 'คะแนนแต่ละรอบ', hint: 'รอบ 1, 2, 3 … (สีเขียว/แดงตามผลผ่าน)' },
  { value: 'total', label: 'คะแนนรวม', hint: 'ตามวิธีคิดของชุดการประเมิน' },
  { value: 'progress', label: 'ความคืบหน้า', hint: 'ประเมินแล้วกี่รอบ' },
];

/** Choose the series, who and what goes into its Excel file — all inside the dialog. */
function SeriesExportDialog({ open, onClose, groups, initialSeriesId, loadTargets, exporting, error, disabledReason, onExport }: {
  open: boolean; onClose: () => void; groups: EvaluationSeriesDto[][]; initialSeriesId: string;
  loadTargets: (id: string) => Promise<SeriesTargetScoreDto[]>; exporting: boolean; error: string; disabledReason?: string;
  onExport: (series: EvaluationSeriesDto, targetIds: string[] | undefined, columns: SeriesExportColumn[]) => void;
}) {
  const [seriesId, setSeriesId] = React.useState('');
  const [targets, setTargets] = React.useState<{ id: string; list: SeriesTargetScoreDto[] } | null>(null);
  const [pickAll, setPickAll] = React.useState(true);
  const [picked, setPicked] = React.useState<string[]>([]);
  const [search, setSearch] = React.useState('');
  const [columns, setColumns] = React.useState<SeriesExportColumn[]>(SERIES_COLUMNS.map((c) => c.value));

  const all = groups.flat();
  const chosenId = seriesId || initialSeriesId;
  const series = all.find((s) => s.id === chosenId);
  // the chosen series' targets, fetched when the dialog shows another series
  React.useEffect(() => {
    if (!open || !chosenId || targets?.id === chosenId) return;
    let active = true;
    loadTargets(chosenId).then((list) => { if (active) setTargets({ id: chosenId, list }); }).catch(() => { if (active) setTargets({ id: chosenId, list: [] }); });
    return () => { active = false; };
  }, [chosenId, loadTargets, open, targets?.id]);

  const list = targets?.id === chosenId ? targets.list : null;
  const q = search.trim().toLocaleLowerCase('th');
  const visible = (list ?? []).filter((t) => !q || `${t.target_name ?? ''} ${t.target_code ?? ''}`.toLocaleLowerCase('th').includes(q));
  const count = pickAll ? list?.length ?? 0 : picked.length;
  const box = { mb: 2, p: 1.75, borderRadius: 2, bgcolor: alpha(ACCENT.violet, 0.04), border: '1px solid', borderColor: alpha(ACCENT.violet, 0.12) };

  return (
    <Dialog open={open} onClose={exporting ? undefined : onClose} data-testid="series-export-dialog" maxWidth="sm" fullWidth slotProps={{ paper: { sx: { borderRadius: 3 } } }}>
      <DialogTitle sx={{ fontWeight: 700, pb: 0.5 }}>ส่งออกคะแนนรายครั้งเป็น Excel</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>เลือกได้ทั้งหมดในหน้าต่างนี้ · ชื่อผู้ถูกประเมินใส่ให้เสมอ</Typography>

        <Box sx={box}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>1. ชุดการประเมิน</Typography>
          <SeriesPicker groups={groups} value={chosenId} onChange={(id) => { setSeriesId(id); setPicked([]); setPickAll(true); setSearch(''); }} testId="series-export-series-input" />
        </Box>

        <Box sx={box}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>2. ผู้ถูกประเมิน</Typography>
          <RadioGroup value={pickAll ? 'all' : 'pick'} onChange={(event) => setPickAll(event.target.value === 'all')}>
            <FormControlLabel value="all" data-testid="series-export-targets-all-radio" control={<Radio size="small" />} label={`ทุกคนในชุด${list ? ` (${list.length})` : ''}`} />
            <FormControlLabel value="pick" data-testid="series-export-targets-pick-radio" control={<Radio size="small" />} label="เลือกเอง" />
          </RadioGroup>
          {!pickAll && (
            <Box sx={{ mt: 1 }}>
              <TextField fullWidth size="small" placeholder="ค้นหาชื่อหรือรหัส…" value={search} onChange={(event) => setSearch(event.target.value)} slotProps={{ htmlInput: { 'data-testid': 'series-export-targets-search-input' } }} />
              <Stack direction="row" spacing={1} sx={{ my: 0.75 }}>
                <Button size="sm" variant="ghost" data-testid="series-export-targets-select-visible-button" onClick={() => setPicked(Array.from(new Set([...picked, ...visible.map((t) => t.target_id)])))}>เลือกทั้งหมดที่แสดง</Button>
                <Button size="sm" variant="ghost" data-testid="series-export-targets-clear-button" onClick={() => setPicked([])}>ล้าง</Button>
              </Stack>
              <Box sx={{ maxHeight: 200, overflowY: 'auto', border: '1px solid', borderColor: 'divider', borderRadius: 1.5, px: 1 }}>
                {!list ? <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>กำลังโหลด…</Typography>
                  : visible.map((t) => (
                    <FormControlLabel key={t.target_id} sx={{ display: 'flex' }} data-testid="series-export-target-option" control={<Checkbox size="small" checked={picked.includes(t.target_id)} onChange={() => setPicked((current) => (current.includes(t.target_id) ? current.filter((id) => id !== t.target_id) : [...current, t.target_id]))} slotProps={{ input: { 'data-testid': 'series-export-target-checkbox' } as React.InputHTMLAttributes<HTMLInputElement> }} />}
                      label={<Typography variant="body2">{t.target_name ?? '—'}{t.target_code ? <Typography component="span" variant="caption" color="text.secondary"> · {t.target_code}</Typography> : null}</Typography>} />
                  ))}
              </Box>
            </Box>
          )}
        </Box>

        <Box sx={{ ...box, mb: 0 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>3. ข้อมูลในแต่ละแถว</Typography>
          {SERIES_COLUMNS.map((column) => (
            <FormControlLabel key={column.value} sx={{ display: 'flex' }} control={<Checkbox size="small" checked={columns.includes(column.value)} onChange={() => setColumns((current) => (current.includes(column.value) ? current.filter((c) => c !== column.value) : [...current, column.value]))} slotProps={{ input: { 'data-testid': `series-export-column-${column.value}-checkbox` } as React.InputHTMLAttributes<HTMLInputElement> }} />}
              label={<Box sx={{ py: 0.25 }}><Typography variant="body2" sx={{ fontWeight: 500, lineHeight: 1.3 }}>{column.label}</Typography><Typography variant="caption" color="text.secondary">{column.hint}</Typography></Box>} />
          ))}
        </Box>
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        {disabledReason && <Alert severity="info" sx={{ mt: 2 }}>{disabledReason}</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mr: 'auto' }}>{count} รายการ</Typography>
        <Button variant="solid" color={ACCENT.red} onClick={onClose} disabled={exporting} data-testid="series-export-cancel-button">ยกเลิก</Button>
        <Button variant="solid" color={ACCENT.green} startIcon={FileDownloadOutlinedIcon} loading={exporting} disabled={Boolean(disabledReason) || !series || count === 0} data-testid="series-export-confirm-button" onClick={() => series && onExport(series, pickAll ? undefined : picked, columns)}>ส่งออก</Button>
      </DialogActions>
    </Dialog>
  );
}

/** One round's score as a soft pill: green = passed, red = not passed, dash = not graded yet. */
function RoundScore({ round }: { round?: SeriesTargetScoreDto['rounds'][number] }) {
  if (!round || round.score_percent == null) return <Typography variant="body2" color="text.disabled">—</Typography>;
  const color = round.is_passed === false ? FAIL : round.is_passed ? PASS : ACCENT.slate;
  return (
    <Box component="span" sx={{ display: 'inline-block', minWidth: 52, px: 1, py: 0.35, borderRadius: 1.5, bgcolor: alpha(color, 0.1), color, fontWeight: 600, fontSize: 13.5, fontVariantNumeric: 'tabular-nums' }}>
      {round.score_percent.toFixed(1)}
    </Box>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
      <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: alpha(color, 0.85) }} />
      <Typography variant="caption" color="text.secondary">{label}</Typography>
    </Stack>
  );
}

/** Searchable series picker — options grouped by course; type a series name, course code or course name. */
function SeriesPicker({ groups, value, onChange, sx, testId }: { groups: EvaluationSeriesDto[][]; value: string; onChange: (id: string) => void; sx?: object; testId?: string }) {
  const options = groups.flat();
  const selected = options.find((s) => s.id === value) ?? null;
  return (
    <Autocomplete
      size="small"
      options={options}
      value={selected}
      onChange={(_, next) => next && onChange(next.id)}
      groupBy={(option) => `${option.course.code ?? ''} · ${option.course.name}`}
      getOptionLabel={(option) => option.name}
      isOptionEqualToValue={(a, b) => a.id === b.id}
      filterOptions={(list, { inputValue }) => {
        const q = inputValue.trim().toLocaleLowerCase('th');
        return !q ? list : list.filter((s) => `${s.name} ${s.code} ${s.course.code ?? ''} ${s.course.name}`.toLocaleLowerCase('th').includes(q));
      }}
      renderOption={(props, option) => {
        const { key, ...rest } = props;
        return (
          <li key={key} {...rest}>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 500 }}>{option.name}</Typography>
              <Typography variant="caption" color="text.secondary">ประเมินแล้ว {option.round_count}/{option.total_rounds ?? '—'} รอบ</Typography>
            </Box>
          </li>
        );
      }}
      noOptionsText="ไม่พบชุดการประเมิน"
      disableClearable={Boolean(selected)}
      renderInput={(params) => <TextField {...params} slotProps={{ ...params.slotProps, htmlInput: { ...params.slotProps.htmlInput, 'data-testid': testId } }} label="ชุดการประเมิน" placeholder="พิมพ์ชื่อชุด รหัสวิชา หรือชื่อวิชา…" />}
      sx={{ minWidth: 280, ...sx }}
    />
  );
}
