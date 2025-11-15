import { useState, useEffect } from "react";
import { X, Loader2 } from "lucide-react";
import type { EPI, EPIInput } from "@/shared/types";

interface EPIModalProps {
  epi: EPI | null;
  onClose: () => void;
}

export default function EPIModal({ epi, onClose }: EPIModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<EPIInput>({
    name: "",
    ca_number: null,
    expiration_date: null,
    quantity: 0,
    category: null,
  });

  useEffect(() => {
    if (epi) {
      setFormData({
        name: epi.name,
        ca_number: epi.ca_number,
        expiration_date: epi.expiration_date,
        quantity: epi.quantity,
        category: epi.category,
      });
    }
  }, [epi]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const url = epi ? `/api/epis/${epi.id}` : "/api/epis";
      const method = epi ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        onClose();
      } else {
        alert("Erro ao salvar EPI");
      }
    } catch (error) {
      console.error("Error saving EPI:", error);
      alert("Erro ao salvar EPI");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h3 className="text-2xl font-bold text-[#00264d]">
            {epi ? "Editar EPI" : "Novo EPI"}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nome do EPI *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
                placeholder="Ex: Capacete de Segurança, Luva, Óculos de Proteção"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Número CA
              </label>
              <input
                type="text"
                value={formData.ca_number || ""}
                onChange={(e) => setFormData({ ...formData, ca_number: e.target.value || null })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
                placeholder="Certificado de Aprovação"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Data de Validade
              </label>
              <input
                type="date"
                value={formData.expiration_date || ""}
                onChange={(e) => setFormData({ ...formData, expiration_date: e.target.value || null })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Quantidade em Estoque *
              </label>
              <input
                type="number"
                required
                min="0"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 0 })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Categoria
              </label>
              <select
                value={formData.category || ""}
                onChange={(e) => setFormData({ ...formData, category: e.target.value || null })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
              >
                <option value="">Selecione uma categoria</option>
                <option value="Proteção da Cabeça">Proteção da Cabeça</option>
                <option value="Proteção dos Olhos e Face">Proteção dos Olhos e Face</option>
                <option value="Proteção Auditiva">Proteção Auditiva</option>
                <option value="Proteção Respiratória">Proteção Respiratória</option>
                <option value="Proteção das Mãos">Proteção das Mãos</option>
                <option value="Proteção dos Pés">Proteção dos Pés</option>
                <option value="Proteção do Corpo">Proteção do Corpo</option>
                <option value="Proteção Contra Quedas">Proteção Contra Quedas</option>
              </select>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-all"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 bg-[#009e60] hover:bg-[#008050] text-white font-semibold py-3 px-6 rounded-lg shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Salvando...
                </>
              ) : (
                "Salvar"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
