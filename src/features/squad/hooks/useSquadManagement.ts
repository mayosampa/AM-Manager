import { useEffect, useMemo, useState } from 'react';
import type { MatchRecord, Player, PlayerDisciplineState, PositionGroup } from '../../../types';
import { useTeam } from '../../../context/TeamContext';
import { useTeamStats } from '../../../hooks/useTeamStats';
import { db } from '../../../services/db';
import { isActiveRoster, isCallable } from '../domain/availability';
import { getGroupForPosition, getPlayerLine } from '../domain/positions';
import { isValidBirthDate } from '../domain/age';
import { resolveCrestForPdf } from '../../../shared/services/crestImage';
import { downloadRosterPdf } from '../services/rosterPdf';
import {
  buildMarkSuspensionServedPatch,
  calculateTeamDiscipline,
  type PlayerDisciplineSummary,
} from '../../discipline/domain/disciplineCalculator';

export type SquadStatusFilter = 'all' | 'available' | 'injured' | 'suspended' | 'unavailable' | 'archived';

export function useSquadManagement() {
  const { activeTeam, updateTeamPlayers, teamSettings } = useTeam();
  const teamStats = useTeamStats();

  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [showPlayerModal, setShowPlayerModal] = useState(false);
  const [playerForm, setPlayerForm] = useState<Partial<Player>>({});
  const [isEditingPlayer, setIsEditingPlayer] = useState(false);
  const [formError, setFormError] = useState('');
  const [isSavingPlayer, setIsSavingPlayer] = useState(false);

  const [activeTab, setActiveTab] = useState<PositionGroup>('Todos');
  const [statusFilter, setStatusFilter] = useState<SquadStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>('');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  const players = useMemo(() => (activeTeam?.players || []).filter(Boolean), [activeTeam?.players]);
  const crestUrl = activeTeam?.crestUrl || teamSettings?.crestUrl;

  useEffect(() => {
    let active = true;
    if (!activeTeam?.id) {
      setMatches([]);
      return;
    }
    db.getMatches(activeTeam.id)
      .then(list => {
        if (active) setMatches(list || []);
      })
      .catch(() => {
        if (active) setMatches([]);
      });
    return () => {
      active = false;
    };
  }, [activeTeam?.id]);

  const disciplineMap = useMemo<Record<string, PlayerDisciplineSummary>>(
    () => calculateTeamDiscipline(players, matches, teamSettings?.disciplineRules),
    [players, matches, teamSettings?.disciplineRules]
  );

  const saveRosterQuietly = (nextPlayers: Player[]) => {
    updateTeamPlayers(nextPlayers).catch(() => undefined);
  };

  const hasDuplicateNumber = (num: number, ignoreId?: string) =>
    players.some(p => p.id !== ignoreId && isActiveRoster(p) && p.number === num);

  const handleOpenNewPlayer = () => {
    setPlayerForm({});
    setIsEditingPlayer(false);
    setFormError('');
    setShowPlayerModal(true);
  };

  const handleOpenEditPlayer = (player: Player) => {
    setPlayerForm(player);
    setIsEditingPlayer(true);
    setFormError('');
    setShowPlayerModal(true);
  };

  const handlePlayerPhotoUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = event => {
      const img = new Image();
      img.onload = () => {
        const SIZE = 200;
        const canvas = document.createElement('canvas');
        canvas.width = SIZE;
        canvas.height = SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, SIZE, SIZE);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setPlayerForm(prev => ({ ...prev, photoUrl: compressedDataUrl }));
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const savePlayer = async () => {
    if (!activeTeam || isSavingPlayer) return;

    const name = (playerForm.name || '').trim();
    if (!name) {
      setFormError('El nombre o apodo es obligatorio.');
      return;
    }

    const number = playerForm.number;
    if (typeof number !== 'number' || !Number.isInteger(number) || number < 0 || number > 99) {
      setFormError('Introduce un dorsal válido (entre 0 y 99).');
      return;
    }

    const willBeActive = playerForm.isActive !== false;
    if (willBeActive && hasDuplicateNumber(number, isEditingPlayer ? playerForm.id : undefined)) {
      setFormError(`El dorsal ${number} ya lo lleva otro jugador activo del equipo.`);
      return;
    }

    const position = (playerForm.position || '').trim();
    const line = getGroupForPosition(position) ?? (isEditingPlayer ? getPlayerLine(playerForm) : null);
    if (!line) {
      setFormError('Selecciona la posición principal.');
      return;
    }

    if (playerForm.birthDate && !isValidBirthDate(playerForm.birthDate)) {
      setFormError('La fecha de nacimiento no es válida (no puede ser futura ni anterior a 1900).');
      return;
    }

    const cleaned: Partial<Player> = {
      ...playerForm,
      name,
      number,
      position,
      positionGroup: line,
      originOrLicense: playerForm.originOrLicense?.trim() || undefined,
      secondaryPosition: playerForm.secondaryPosition || undefined,
      birthDate: playerForm.birthDate || undefined,
    };

    let currentPlayers = [...activeTeam.players];
    if (isEditingPlayer) {
      currentPlayers = currentPlayers.map(p => (p.id === cleaned.id ? ({ ...p, ...cleaned } as Player) : p));
    } else {
      const newPlayer: Player = {
        ...cleaned,
        id: Math.random().toString(36).slice(2, 11),
        form: 80,
        minutes: 0,
        status: cleaned.status || 'available',
        height: cleaned.height || '',
        foot: cleaned.foot || 'Diestro',
        stats: { matchesPlayed: 0, minutesPlayed: 0, goals: 0, assists: 0, yellowCards: 0, redCards: 0 },
        attendance: { trainingPercentage: 100, matchPercentage: 100 },
        evaluations: [],
        notes: cleaned.notes || '',
      } as Player;
      currentPlayers.push(newPlayer);
    }

    setIsSavingPlayer(true);
    try {
      await updateTeamPlayers(currentPlayers);
      setFormError('');
      setShowPlayerModal(false);
    } catch {
      setFormError('No se pudo guardar el jugador en Supabase. Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      setIsSavingPlayer(false);
    }
  };

  const deletePlayer = (id: string) => {
    if (!activeTeam) return;
    if (
      !window.confirm(
        '¿Estás seguro de eliminar DEFINITIVAMENTE a este jugador? Sus datos históricos se perderán de su ficha, aunque seguirán en el historial de partidos.'
      )
    ) {
      return;
    }
    saveRosterQuietly(activeTeam.players.filter(p => p.id !== id));
    if (selectedPlayerId === id) setSelectedPlayerId('');
  };

  const archivePlayer = (id: string) => {
    if (!activeTeam) return;
    if (!window.confirm('¿Quieres dar de baja a este jugador? Desaparecerá de la plantilla activa pero conservará su ficha.')) {
      return;
    }
    saveRosterQuietly(activeTeam.players.map(p => (p.id === id ? { ...p, isActive: false } : p)));
    if (selectedPlayerId === id) setSelectedPlayerId('');
  };

  const restorePlayer = (id: string) => {
    if (!activeTeam) return;
    const target = activeTeam.players.find(p => p.id === id);
    if (target && hasDuplicateNumber(target.number, id)) {
      window.alert(
        `No se puede restaurar a este jugador: el dorsal ${target.number} ya lo lleva otro jugador activo. Edita el dorsal de uno de los dos primero.`
      );
      return;
    }
    saveRosterQuietly(activeTeam.players.map(p => (p.id === id ? { ...p, isActive: true } : p)));
    if (selectedPlayerId === id) setSelectedPlayerId('');
  };

  const quickUpdateStatus = (playerId: string, status: 'available' | 'injured' | 'unavailable', isSuspended?: boolean) => {
    if (!activeTeam) return;
    const updated = activeTeam.players.map(p =>
      p.id === playerId
        ? {
            ...p,
            status,
            isSuspended: isSuspended !== undefined ? isSuspended : p.isSuspended,
            disciplineState:
              isSuspended !== undefined
                ? { ...(p.disciplineState || {}), pendingSuspensionMatches: isSuspended ? Math.max(1, p.disciplineState?.pendingSuspensionMatches || 1) : 0 }
                : p.disciplineState,
          }
        : p
    );
    saveRosterQuietly(updated);
  };

  const updatePlayerNotes = (playerId: string, notes: string) => {
    if (!activeTeam) return;
    saveRosterQuietly(activeTeam.players.map(p => (p.id === playerId ? { ...p, notes } : p)));
  };

  const addPlayerEvaluation = (playerId: string, rating: number, notes: string) => {
    if (!activeTeam) return;
    const updated = activeTeam.players.map(p =>
      p.id === playerId
        ? {
            ...p,
            evaluations: [
              { matchId: `m-${Date.now()}`, date: new Date().toLocaleDateString(), rating, notes, opponent: 'Rival (Manual)' },
              ...(p.evaluations || []),
            ],
          }
        : p
    );
    saveRosterQuietly(updated);
  };

  const handleUpdateDiscipline = (
    playerId: string,
    disciplineState: PlayerDisciplineState,
    isSuspended: boolean,
    suspensionReason?: string
  ) => {
    if (!activeTeam) return;
    saveRosterQuietly(
      activeTeam.players.map(p =>
        p.id === playerId ? { ...p, disciplineState, isSuspended, suspensionReason } : p
      )
    );
  };

  const handleMarkSuspensionServed = (playerId: string) => {
    if (!activeTeam) return;
    saveRosterQuietly(
      activeTeam.players.map(p => {
        if (p.id !== playerId) return p;
        const patch = buildMarkSuspensionServedPatch(p, matches, teamSettings?.disciplineRules);
        return { ...p, ...patch };
      })
    );
  };

  const isPlayerSuspendedEffective = (p: Player) =>
    isActiveRoster(p) && (Boolean(p.isSuspended) || disciplineMap[p.id]?.status === 'sancionado');

  const filteredPlayers = useMemo(() => {
    return players.filter(p => {
      const logicalGroup = getPlayerLine(p);
      const matchesTab = activeTab === 'Todos' || logicalGroup === activeTab;
      const matchesSearch = (p.name || '').toLowerCase().includes(searchQuery.toLowerCase());
      let matchesStatus = true;
      if (statusFilter === 'available') {
        matchesStatus = isCallable(p) && disciplineMap[p.id]?.status !== 'sancionado';
      } else if (statusFilter === 'injured') {
        matchesStatus = isActiveRoster(p) && p.status === 'injured';
      } else if (statusFilter === 'suspended') {
        matchesStatus = isPlayerSuspendedEffective(p);
      } else if (statusFilter === 'unavailable') {
        matchesStatus = isActiveRoster(p) && p.status === 'unavailable';
      } else if (statusFilter === 'archived') {
        matchesStatus = !isActiveRoster(p);
      }
      return matchesTab && matchesSearch && matchesStatus;
    });
  }, [players, activeTab, searchQuery, statusFilter, disciplineMap]);

  const selectedPlayer = players.find(p => p.id === selectedPlayerId) || filteredPlayers[0] || players[0];

  const generatePDF = async () => {
    if (!activeTeam || isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    try {
      const crest = await resolveCrestForPdf(crestUrl);
      await downloadRosterPdf({ teamName: activeTeam.name, crest, players: activeTeam.players });
    } catch (err) {
      console.error('Error generating PDF:', err);
      alert('No se pudo generar el PDF de la plantilla.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return {
    activeTeam,
    players,
    filteredPlayers,
    selectedPlayer,
    selectedPlayerId,
    setSelectedPlayerId,
    teamStats,
    disciplineMap,
    activeTab,
    setActiveTab,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    showPlayerModal,
    setShowPlayerModal,
    playerForm,
    setPlayerForm,
    isEditingPlayer,
    formError,
    isSavingPlayer,
    isGeneratingPdf,
    showImportModal,
    setShowImportModal,
    handleOpenNewPlayer,
    handleOpenEditPlayer,
    handlePlayerPhotoUpload,
    savePlayer,
    deletePlayer,
    archivePlayer,
    restorePlayer,
    quickUpdateStatus,
    updatePlayerNotes,
    addPlayerEvaluation,
    handleUpdateDiscipline,
    handleMarkSuspensionServed,
    generatePDF,
    isPlayerSuspendedEffective,
  };
}
