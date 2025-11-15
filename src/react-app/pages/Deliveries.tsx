import Layout from "@/react-app/components/Layout";
import { useState, useEffect } from "react";
import { Plus, Search, FileText, Clock, CheckCircle, XCircle, Loader2, Copy } from "lucide-react";
import DeliveryModal from "@/react-app/components/DeliveryModal";

interface DeliveryWithDetails {
  id: number;
  collaborator_id: number;
  collaborator_name: string;
  delivery_date: string;
  signature_type: "local" | "remote";
  signature_status: "signed" | "pending" | "expired";
  pdf_url: string | null;
  hash: string | null;
  created_at: string;
}

export default function DeliveriesPage() {
  const [deliveries, setDeliveries] = useState<DeliveryWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    fetchDeliveries();
  }, []);

  const fetchDeliveries = async () => {
    try {
      const response = await fetch("/api/deliveries");
      const data = await response.json();
      setDeliveries(data);
    } catch (error) {
      console.error("Error fetching deliveries:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    fetchDeliveries();
  };

  const copySignatureLink = (hash: string) => {
    const link = `${window.location.origin}/sign/${hash}`;
    navigator.clipboard.writeText(link).then(() => {
      alert("Link copiado para a área de transferência!");
    }).catch(() => {
      alert(`Link: ${link}`);
    });
  };

  const filteredDeliveries = deliveries.filter((d) =>
    d.collaborator_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status: string, type: string) => {
    if (type === "local" || status === "signed") {
      return (
        <span className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
          <CheckCircle className="w-3 h-3" />
          Assinado
        </span>
      );
    }
    if (status === "pending") {
      return (
        <span className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
          <Clock className="w-3 h-3" />
          Pendente
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
        <XCircle className="w-3 h-3" />
        Expirado
      </span>
    );
  };

  return (
    <Layout>
      <div className="p-6 md:p-8">
        <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-[#00264d]">Entregas</h2>
            <p className="text-gray-600 mt-1">Registro de entrega de EPIs</p>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 bg-[#009e60] hover:bg-[#008050] text-white font-semibold py-3 px-6 rounded-lg shadow-lg transition-all"
          >
            <Plus className="w-5 h-5" />
            Nova Entrega
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Buscar por colaborador..."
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
          ) : filteredDeliveries.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              {searchTerm ? "Nenhuma entrega encontrada" : "Nenhuma entrega registrada"}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Colaborador</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Data</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Tipo</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredDeliveries.map((delivery) => (
                    <tr key={delivery.id} className="hover:bg-gray-50">
                      <td className="px-4 py-4 text-sm text-gray-900">{delivery.collaborator_name}</td>
                      <td className="px-4 py-4 text-sm text-gray-600">
                        {new Date(delivery.delivery_date).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-4 py-4 text-sm">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          delivery.signature_type === 'local' 
                            ? 'bg-blue-100 text-blue-800' 
                            : 'bg-purple-100 text-purple-800'
                        }`}>
                          {delivery.signature_type === 'local' ? 'Local' : 'Remota'}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-sm">
                        {getStatusBadge(delivery.signature_status, delivery.signature_type)}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex gap-2">
                          {delivery.pdf_url && (
                            <a
                              href={`/api/deliveries/${delivery.id}/pdf`}
                              download
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="Baixar PDF"
                            >
                              <FileText className="w-4 h-4" />
                            </a>
                          )}
                          {delivery.signature_type === 'remote' && delivery.hash && delivery.signature_status === 'pending' && (
                            <button
                              onClick={() => copySignatureLink(delivery.hash!)}
                              className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                              title="Copiar link de assinatura"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                          )}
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
        <DeliveryModal onClose={handleModalClose} />
      )}
    </Layout>
  );
}
