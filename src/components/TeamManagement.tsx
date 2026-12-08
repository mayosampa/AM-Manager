import React from 'react';
import { Users } from 'lucide-react';
import { useSquadManagement } from '../features/squad/hooks/useSquadManagement';
import { SquadKpiStrip } from '../features/squad/components/SquadKpiStrip';
import { SquadToolbarAndFilters } from '../features/squad/components/SquadToolbarAndFilters';
import { SquadRosterTable } from '../features/squad/components/SquadRosterTable';
import { PlayerDetailPanel } from '../features/squad/components/PlayerDetailPanel';
import { PlayerFormModal } from '../features/squad/components/PlayerFormModal';
import { RosterImportModal } from '../features/squad/components/RosterImportModal';

export function TeamManagement() {
  const vm = useSquadManagement();

  if (!vm.activeTeam) {
    return (
      <div className="flex flex-col items-center justify-center h-full w-full bg-white border border-slate-200 rounded-lg p-12 text-center shadow-xs">
        <Users className="w-8 h-8 text-slate-400 mb-3" />
        <h2 className="text-[16px] font-semibold text-slate-900 mb-1">Ningún equipo seleccionado</h2>
        <p className="text-[13px] text-slate-500">
          Selecciona o crea un equipo desde el Panel General para gestionar su plantilla.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto w-full h-full flex flex-col gap-5 pb-16 min-w-0">
      <SquadKpiStrip
        players={vm.players}
        statusFilter={vm.statusFilter}
        disciplineMap={vm.disciplineMap}
        onSelectFilter={vm.setStatusFilter}
      />

      <div className="flex flex-col xl:flex-row items-start gap-6 min-w-0">
        <div className="w-full xl:w-[56%] flex flex-col gap-3 min-w-0">
          <SquadToolbarAndFilters
            players={vm.players}
            activeTab={vm.activeTab}
            onChangeTab={vm.setActiveTab}
            statusFilter={vm.statusFilter}
            onChangeStatusFilter={vm.setStatusFilter}
            searchQuery={vm.searchQuery}
            onChangeSearch={vm.setSearchQuery}
            isGeneratingPdf={vm.isGeneratingPdf}
            disciplineMap={vm.disciplineMap}
            onOpenImport={() => vm.setShowImportModal(true)}
            onGeneratePdf={() => void vm.generatePDF()}
            onOpenNewPlayer={vm.handleOpenNewPlayer}
          />

          <SquadRosterTable
            players={vm.filteredPlayers}
            selectedPlayerId={vm.selectedPlayer?.id}
            teamStats={vm.teamStats}
            disciplineMap={vm.disciplineMap}
            onSelectPlayer={vm.setSelectedPlayerId}
            onEditPlayer={vm.handleOpenEditPlayer}
          />
        </div>

        <div className="w-full xl:w-[44%] xl:sticky xl:top-6 min-w-0">
          <PlayerDetailPanel
            player={vm.selectedPlayer}
            teamStats={vm.teamStats}
            disciplineSummary={vm.selectedPlayer ? vm.disciplineMap[vm.selectedPlayer.id] : undefined}
            onEdit={vm.handleOpenEditPlayer}
            onArchive={vm.archivePlayer}
            onRestore={vm.restorePlayer}
            onDelete={vm.deletePlayer}
            onQuickStatus={vm.quickUpdateStatus}
            onUpdateNotes={vm.updatePlayerNotes}
            onAddEvaluation={vm.addPlayerEvaluation}
            onUpdateDiscipline={vm.handleUpdateDiscipline}
            onMarkSuspensionServed={vm.handleMarkSuspensionServed}
          />
        </div>
      </div>

      <PlayerFormModal
        isOpen={vm.showPlayerModal}
        isEditing={vm.isEditingPlayer}
        playerForm={vm.playerForm}
        formError={vm.formError}
        isSaving={vm.isSavingPlayer}
        onChangeForm={vm.setPlayerForm}
        onUploadPhoto={vm.handlePlayerPhotoUpload}
        onSave={() => void vm.savePlayer()}
        onClose={() => vm.setShowPlayerModal(false)}
      />

      <RosterImportModal isOpen={vm.showImportModal} onClose={() => vm.setShowImportModal(false)} />
    </div>
  );
}
