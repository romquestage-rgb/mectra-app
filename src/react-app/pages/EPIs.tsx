import Layout from "@/react-app/components/Layout";
import { useState, useEffect } from "react";
import { Plus, Search, Edit2, Trash2, Loader2, AlertCircle } from "lucide-react";
import EPIModal from "@/react-app/components/EPIModal";
import type { EPI } from "@/shared/types";

export default function EPIsPage() {
  const [epis, setEpis] = useState<EPI[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEPI, setSelectedEPI] = useState<EPI | null>(null);

  useEffect(() => {
    fetchEPIs();
  }, []);

  const fetchEPIs = async () => {
    try {
      const response = await fetch("/api/epis");
      const data = await response.json();
      setEpis(data);
    } catch (error) {
      console.error("Error fetching EPIs:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Tem certeza que deseja excluir este EPI?")) return;

    try {
      await fetch(`/api/epis/${id}`, { method: "DELETE" });
      setEpis(epis.filter((e) => e.id !== id));
    } catch (error) {
      console.error("Error deleting EPI:", error);
    }
  };

  const handleEdit = (epi: EPI) => {
    setSelectedEPI(epi);
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedEPI(null);
    fetchEPIs();
  };

  const filteredEPIs = epis.filter((e) =>
    e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (e.ca_number && e.ca_number.includes(searchTerm)) ||
    (e.category && e.category.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const isExpired = (expirationDate: string | null) => {
    if (!expirationDate) return false;
    return new Date(expirationDate) < new Date();
  };

  const isExpiringSoon = (expirationDate: string | null) => {
    if (!expirationDate) return false;
    const today = new Date();
    const expiration = new Date(expirationDate);
    const daysUntilExpiration = Math.floor((expiration.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return daysUntilExpiration > 0 && daysUntilExpiration <= 30;
  };

  return (
    <Layout>
      <div className="p-6 md:p-8">
        <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-[#00264d]">EPIs</h2>
            <p className="text-gray-600 mt-1">Equipamentos de Proteção Individual</p>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 bg-[#009e60] hover:bg-[#008050] text-white font-semibold py-3 px-6 rounded-lg shadow-lg transition-all"
          >
            <Plus className="w-5 h-5" />
            Novo EPI
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Buscar por nome, CA ou categoria..."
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
          ) : filteredEPIs.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              {searchTerm ? "Nenhum EPI encontrado" : "Nenhum EPI cadastrado"}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Nome</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">CA</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Categoria</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Validade</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Estoque</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredEPIs.map((epi) => (
                    <tr key={epi.id} className="hover:bg-gray-50">
                      <td className="px-4 py-4 text-sm text-gray-900">{epi.name}</td>
                      <td className="px-4 py-4 text-sm text-gray-600">{epi.ca_number || "-"}</td>
                      <td className="px-4 py-4 text-sm text-gray-600">{epi.category || "-"}</td>
                      <td className="px-4 py-4 text-sm">
                        {epi.expiration_date ? (
                          <span className={`flex items-center gap-1 ${
                            isExpired(epi.expiration_date) 
                              ? 'text-red-600' 
                              : isExpiringSoon(epi.expiration_date) 
                              ? 'text-yellow-600' 
                              : 'text-gray-600'
                          }`}>
                            {(isExpired(epi.expiration_date) || isExpiringSoon(epi.expiration_date)) && (
                              <AlertCircle className="w-4 h-4" />
                            )}
                            {new Date(epi.expiration_date).toLocaleDateString('pt-BR')}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="px-4 py-4 text-sm">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          epi.quantity === 0 
                            ? 'bg-red-100 text-red-800' 
                            : epi.quantity < 10 
                            ? 'bg-yellow-100 text-yellow-800' 
                            : 'bg-green-100 text-green-800'
                        }`}>
                          {epi.quantity} un.
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEdit(epi)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(epi.id)}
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
        <EPIModal
          epi={selectedEPI}
          onClose={handleModalClose}
        />
      )}
    </Layout>
  );
}
