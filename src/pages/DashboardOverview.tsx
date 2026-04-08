import { useDashboardData } from '@/hooks/useDashboardData';
import type { GrussErfassen } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { GrussErfassenDialog } from '@/components/dialogs/GrussErfassenDialog';
import {
  IconAlertCircle,
  IconCheck,
  IconRefresh,
  IconTool,
  IconPlus,
  IconPencil,
  IconTrash,
  IconSearch,
  IconMessages,
  IconUserHeart,
  IconMessageCircle2,
  IconHeart,
} from '@tabler/icons-react';

const APPGROUP_ID = '69d618e174494f0a588e072e';
const REPAIR_ENDPOINT = '/claude/build/repair';

export default function DashboardOverview() {
  const {
    grussErfassen,
    loading, error, fetchAll,
  } = useDashboardData();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<GrussErfassen | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GrussErfassen | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return grussErfassen;
    return grussErfassen.filter(r =>
      (r.fields.vorname ?? '').toLowerCase().includes(q) ||
      (r.fields.nachname ?? '').toLowerCase().includes(q) ||
      (r.fields.nachricht ?? '').toLowerCase().includes(q)
    );
  }, [grussErfassen, searchQuery]);

  const withMessage = useMemo(() =>
    grussErfassen.filter(r => r.fields.nachricht?.trim()).length,
    [grussErfassen]
  );

  const handleCreate = async (fields: GrussErfassen['fields']) => {
    await LivingAppsService.createGrussErfassenEntry(fields);
    fetchAll();
  };

  const handleEdit = async (fields: GrussErfassen['fields']) => {
    if (!editRecord) return;
    await LivingAppsService.updateGrussErfassenEntry(editRecord.record_id, fields);
    fetchAll();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteGrussErfassenEntry(deleteTarget.record_id);
    setDeleteTarget(null);
    fetchAll();
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Gästebuch</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Grüße und Nachrichten aller Besucher</p>
        </div>
        <Button onClick={() => { setEditRecord(null); setDialogOpen(true); }} className="shrink-0 w-full sm:w-auto">
          <IconPlus size={16} className="mr-1.5 shrink-0" />
          Gruß hinzufügen
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard
          title="Grüße gesamt"
          value={String(grussErfassen.length)}
          description="Einträge im Gästebuch"
          icon={<IconMessages size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Mit Nachricht"
          value={String(withMessage)}
          description="Einträge mit persönlicher Botschaft"
          icon={<IconHeart size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Besucher"
          value={String(new Set(grussErfassen.map(r => `${r.fields.vorname ?? ''}${r.fields.nachname ?? ''}`).filter(Boolean)).size)}
          description="Unterschiedliche Personen"
          icon={<IconUserHeart size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Search */}
      <div className="relative">
        <IconSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
        <Input
          className="pl-9"
          placeholder="Nach Name oder Nachricht suchen..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Feed */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
          <IconMessageCircle2 size={48} className="text-muted-foreground" stroke={1.5} />
          <div>
            <p className="font-semibold text-foreground">
              {searchQuery ? 'Keine Treffer gefunden' : 'Noch keine Grüße'}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              {searchQuery ? 'Versuche einen anderen Suchbegriff.' : 'Sei der Erste und hinterlasse einen Gruß!'}
            </p>
          </div>
          {!searchQuery && (
            <Button size="sm" onClick={() => { setEditRecord(null); setDialogOpen(true); }}>
              <IconPlus size={14} className="mr-1" />
              Gruß hinzufügen
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((record) => (
            <GrussCard
              key={record.record_id}
              record={record}
              onEdit={() => { setEditRecord(record); setDialogOpen(true); }}
              onDelete={() => setDeleteTarget(record)}
            />
          ))}
        </div>
      )}

      {/* Dialogs */}
      <GrussErfassenDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditRecord(null); }}
        onSubmit={editRecord ? handleEdit : handleCreate}
        defaultValues={editRecord?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['GrussErfassen']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Eintrag löschen"
        description={`Möchtest du den Gruß von ${[deleteTarget?.fields.vorname, deleteTarget?.fields.nachname].filter(Boolean).join(' ') || 'diesem Besucher'} wirklich löschen?`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function GrussCard({
  record,
  onEdit,
  onDelete,
}: {
  record: GrussErfassen;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const fullName = [record.fields.vorname, record.fields.nachname].filter(Boolean).join(' ');
  const initials = [record.fields.vorname?.[0], record.fields.nachname?.[0]].filter(Boolean).join('').toUpperCase() || '?';

  return (
    <div className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-3 overflow-hidden hover:shadow-md transition-shadow">
      <div className="flex items-start gap-3 min-w-0">
        {/* Avatar */}
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0 text-primary font-semibold text-sm">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-foreground truncate">{fullName || <span className="text-muted-foreground italic">Unbekannt</span>}</p>
          {record.createdat && (
            <p className="text-xs text-muted-foreground">
              {new Date(record.createdat).toLocaleDateString('de-DE', { day: '2-digit', month: 'short', year: 'numeric' })}
            </p>
          )}
        </div>
      </div>

      {record.fields.nachricht ? (
        <p className="text-sm text-muted-foreground line-clamp-4 leading-relaxed flex-1">
          "{record.fields.nachricht}"
        </p>
      ) : (
        <p className="text-sm text-muted-foreground/50 italic">Keine Nachricht hinterlassen.</p>
      )}

      <div className="flex gap-2 pt-1 border-t border-border/50">
        <Button
          variant="ghost"
          size="sm"
          className="flex-1 h-8 text-xs"
          onClick={onEdit}
        >
          <IconPencil size={13} className="mr-1 shrink-0" />
          Bearbeiten
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="flex-1 h-8 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
          onClick={onDelete}
        >
          <IconTrash size={13} className="mr-1 shrink-0" />
          Löschen
        </Button>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-10 w-full rounded-xl" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) {
            setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          }
          if (content.startsWith('[DONE]')) {
            setRepairDone(true);
            setRepairing(false);
          }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) {
            setRepairFailed(true);
          }
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte laden Sie die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Reparatur läuft...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen. Bitte kontaktiere den Support.</p>}
    </div>
  );
}
