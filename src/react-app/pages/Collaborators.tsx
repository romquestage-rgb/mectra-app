import Layout from "@/react-app/components/Layout";
import { useState, useEffect } from "react";
import { Plus, Search, Edit2, Trash2, Loader2 } from "lucide-react";
import CollaboratorModal from "@/react-app/components/CollaboratorModal";
import type { Collaborator } from "@/shared/types";

export default function CollaboratorsPage() {
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCollaborator, setSelectedCollaborator] = useState<Collaborator | null>(null);

  useEffect(() => {
    fetchCollaborators();
  }, []);

  const fetchCollaborators = async () => {
    try {
      const response = await fetch("/api/collaborators");
      const data = await response.json();
      setCollaborators(data);
    } catch (error) {
      console.error("Error fetching collaborators:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Tem certeza que deseja excluir este colaborador?")) return;

    try {
      await fetch(`/api/collaborators/${id}`, { method: "DELETE" });
      setCollaborators(collaborators.filter((c) => c.id !== id));
    } catch (error) {
      console.error("Error deleting collaborator:", error);
    }
  };

  const handleEdit = (collaborator: Collaborator) => {
    setSelectedCollaborator(collaborator);
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedCollaborator(null);
    fetchCollaborators();
  };

  const filteredCollaborators = collaborators.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.cpf.includes(searchTerm) ||
    c.function.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Layout>
      <div className="p-6 md:p-8">
        <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-[#00264d]">Colaboradores</h2>
            <p className="text-gray-600 mt-1">Gerencie os colaboradores cadastrados</p>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 bg-[#009e60] hover:bg-[#008050] text-white font-semibold py-3 px-6 rounded-lg shadow-lg transition-all"
          >
            <Plus className="w-5 h-5" />
            Novo Colaborador
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Buscar por nome, CPF ou função..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
              />
            </div>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 text-[#009e60] animate-spin" />
            </div>
          ) : filteredCollaborators.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              {searchTerm ? "Nenhum colaborador encontrado" : "Nenhum colaborador cadastrado"}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Nome</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">CPF</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Empresa</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Função</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredCollaborators.map((collaborator) => (
                    <tr key={collaborator.id} className="hover:bg-gray-50">
                      <td className="px-4 py-4 text-sm text-gray-900">{collaborator.name}</td>
                      <td className="px-4 py-4 text-sm text-gray-600">{collaborator.cpf}</td>
                      <td className="px-4 py-4 text-sm">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          collaborator.company === 'Transareia' 
                            ? 'bg-blue-100 text-blue-800' 
                            : 'bg-purple-100 text-purple-800'
                        }`}>
                          {collaborator.company}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600">{collaborator.function}</td>
                      <td className="px-4 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEdit(collaborator)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(collaborator.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {isModalOpen && (
        <CollaboratorModal
          collaborator={selectedCollaborator}
          onClose={handleModalClose}
        />
      )}
    </Layout>
  );
}
