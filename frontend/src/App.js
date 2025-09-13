import React, { useState, useEffect } from 'react';
import './App.css';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

// Sample component images
const COMPONENT_IMAGES = [
  'https://images.unsplash.com/photo-1555664424-778a1e5e1b48?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzZ8MHwxfHNlYXJjaHwxfHxlbGVjdHJvbmljJTIwY29tcG9uZW50c3xlbnwwfHx8fDE3NTc3NTczMDB8MA&ixlib=rb-4.1.0&q=85',
  'https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHwxfHxjaXJjdWl0JTIwYm9hcmR8ZW58MHx8fHwxNzU3NzU3MzA1fDA&ixlib=rb-4.1.0&q=85',
  'https://images.unsplash.com/photo-1562408590-e32931084e23?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHwyfHxjaXJjdWl0JTIwYm9hcmR8ZW58MHx8fHwxNzU3NzU3MzA1fDA&ixlib=rb-4.1.0&q=85',
  'https://images.unsplash.com/photo-1518770660439-4636190af475?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzZ8MHwxfHNlYXJjaHwyfHxlbGVjdHJvbmljJTIwY29tcG9uZW50c3xlbnwwfHx8fDE3NTc3NTczMDB8MA&ixlib=rb-4.1.0&q=85',
  'https://images.unsplash.com/photo-1580584126903-c17d41830450?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHwzfHxjaXJjdWl0JTIwYm9hcmR8ZW58MHx8fHwxNzU3NzU3MzA1fDA&ixlib=rb-4.1.0&q=85',
  'https://images.unsplash.com/photo-1700427296131-0cc4c4610fc6?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzZ8MHwxfHNlYXJjaHwzfHxlbGVjdHJvbmljJTIwY29tcG9uZW50c3xlbnwwfHx8fDE3NTc3NTczMDB8MA&ixlib=rb-4.1.0&q=85',
  'https://images.pexels.com/photos/343457/pexels-photo-343457.jpeg',
  'https://images.pexels.com/photos/459411/pexels-photo-459411.jpeg'
];

function App() {
  const [components, setComponents] = useState([]);
  const [stats, setStats] = useState({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingComponent, setEditingComponent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    reference: '',
    description: '',
    quantity: 0,
    unit_price: 0,
    category: 'General',
    minimum_stock: 5,
    image_url: ''
  });

  // Autocomplete state
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const [showQuantityDialog, setShowQuantityDialog] = useState(false);
  const [selectedComponent, setSelectedComponent] = useState(null);
  const [quantityToAdd, setQuantityToAdd] = useState('');

  // Fetch components
  const fetchComponents = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${BACKEND_URL}/api/components`);
      if (!response.ok) throw new Error('Failed to fetch components');
      const data = await response.json();
      setComponents(data);
    } catch (err) {
      setError('Erreur lors du chargement des composants');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch statistics
  const fetchStats = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/stats`);
      if (!response.ok) throw new Error('Failed to fetch stats');
      const data = await response.json();
      setStats(data);
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  useEffect(() => {
    fetchComponents();
    fetchStats();
  }, []);

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const url = editingComponent 
        ? `${BACKEND_URL}/api/components/${editingComponent.id}`
        : `${BACKEND_URL}/api/components`;
      
      const method = editingComponent ? 'PUT' : 'POST';
      
      // Assign random image if none provided
      const dataToSend = {
        ...formData,
        image_url: formData.image_url || COMPONENT_IMAGES[Math.floor(Math.random() * COMPONENT_IMAGES.length)]
      };
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(dataToSend),
      });

      if (!response.ok) throw new Error(`Failed to ${editingComponent ? 'update' : 'create'} component`);

      await fetchComponents();
      await fetchStats();
      handleCancel();
    } catch (err) {
      setError(`Erreur lors de ${editingComponent ? 'la modification' : 'la création'} du composant`);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Handle quantity change
  const updateQuantity = async (componentId, change) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/components/${componentId}/quantity`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ quantity_change: change }),
      });

      if (!response.ok) throw new Error('Failed to update quantity');

      await fetchComponents();
      await fetchStats();
    } catch (err) {
      setError('Erreur lors de la mise à jour de la quantité');
      console.error(err);
    }
  };

  // Filter components for suggestions
  const filterSuggestions = (value, field) => {
    if (!value || value.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const filtered = components.filter(component => 
      component[field].toLowerCase().includes(value.toLowerCase()) ||
      component.name.toLowerCase().includes(value.toLowerCase()) ||
      component.reference.toLowerCase().includes(value.toLowerCase())
    );

    setSuggestions(filtered.slice(0, 5)); // Limit to 5 suggestions
    setShowSuggestions(filtered.length > 0 && !editingComponent); // Don't show suggestions when editing
    setActiveSuggestion(-1);
  };

  // Handle form input change with autocomplete
  const handleInputChange = (field, value) => {
    setFormData({...formData, [field]: value});
    
    // Trigger suggestions for name and reference fields
    if (field === 'name' || field === 'reference') {
      filterSuggestions(value, field);
    }
  };

  // Handle suggestion selection
  const handleSuggestionClick = (component) => {
    setShowSuggestions(false);
    setSuggestions([]);
    setSelectedComponent(component);
    setShowQuantityDialog(true);
  };

  // Handle quantity addition
  const handleQuantityAddition = async () => {
    if (!quantityToAdd || isNaN(quantityToAdd) || parseInt(quantityToAdd) <= 0) {
      setError('Veuillez saisir une quantité valide');
      return;
    }

    try {
      await updateQuantity(selectedComponent.id, parseInt(quantityToAdd));
      setShowQuantityDialog(false);
      setSelectedComponent(null);
      setQuantityToAdd('');
      setShowAddForm(false); // Close the add form
      setError(''); // Clear any errors
    } catch (err) {
      setError('Erreur lors de l\'ajout de la quantité');
    }
  };

  // Cancel quantity dialog
  const cancelQuantityDialog = () => {
    setShowQuantityDialog(false);
    setSelectedComponent(null);
    setQuantityToAdd('');
  };

  // Handle keyboard navigation in suggestions
  const handleKeyDown = (e, field) => {
    if (!showSuggestions) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveSuggestion(prev => 
          prev < suggestions.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveSuggestion(prev => prev > 0 ? prev - 1 : -1);
        break;
      case 'Enter':
        e.preventDefault();
        if (activeSuggestion >= 0) {
          handleSuggestionClick(suggestions[activeSuggestion]);
        }
        break;
      case 'Escape':
        setShowSuggestions(false);
        setSuggestions([]);
        setActiveSuggestion(-1);
        break;
    }
  };

  // Handle delete
  const handleDelete = async (componentId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce composant ?')) return;

    try {
      const response = await fetch(`${BACKEND_URL}/api/components/${componentId}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Failed to delete component');

      await fetchComponents();
      await fetchStats();
    } catch (err) {
      setError('Erreur lors de la suppression du composant');
      console.error(err);
    }
  };

  // Handle edit
  const handleEdit = (component) => {
    setEditingComponent(component);
    setFormData({
      name: component.name,
      reference: component.reference,
      description: component.description,
      quantity: component.quantity,
      unit_price: component.unit_price,
      category: component.category || 'General',
      minimum_stock: component.minimum_stock || 5,
      image_url: component.image_url || ''
    });
    setShowAddForm(true);
  };

  // Handle cancel
  const handleCancel = () => {
    setShowAddForm(false);
    setEditingComponent(null);
    setFormData({
      name: '',
      reference: '',
      description: '',
      quantity: 0,
      unit_price: 0,
      category: 'General',
      minimum_stock: 5,
      image_url: ''
    });
    setSuggestions([]);
    setShowSuggestions(false);
    setActiveSuggestion(-1);
    setShowQuantityDialog(false);
    setSelectedComponent(null);
    setQuantityToAdd('');
    setError('');
  };

  // Get stock status
  const getStockStatus = (component) => {
    if (component.quantity === 0) return 'out-of-stock';
    if (component.quantity <= component.minimum_stock) return 'low-stock';
    return 'in-stock';
  };

  // Get stock color
  const getStockColor = (status) => {
    switch (status) {
      case 'out-of-stock': return 'text-red-600 bg-red-100';
      case 'low-stock': return 'text-orange-600 bg-orange-100';
      default: return 'text-green-600 bg-green-100';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50">
      {/* Header */}
      <header className="bg-white shadow-lg border-b-4 border-gradient-to-r from-blue-500 to-purple-600">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            📟 Gestionnaire de Stock Électronique
          </h1>
          <p className="text-gray-600 mt-2">Gérez vos composants électroniques facilement</p>
        </div>
      </header>

      {/* Statistics */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-6 rounded-xl shadow-lg">
            <h3 className="text-lg font-semibold">Total Composants</h3>
            <p className="text-3xl font-bold">{stats.total_components || 0}</p>
          </div>
          <div className="bg-gradient-to-r from-green-500 to-green-600 text-white p-6 rounded-xl shadow-lg">
            <h3 className="text-lg font-semibold">Quantité Totale</h3>
            <p className="text-3xl font-bold">{stats.total_quantity || 0}</p>
          </div>
          <div className="bg-gradient-to-r from-purple-500 to-purple-600 text-white p-6 rounded-xl shadow-lg">
            <h3 className="text-lg font-semibold">Valeur Totale</h3>
            <p className="text-3xl font-bold">{stats.total_value || 0}€</p>
          </div>
          <div className="bg-gradient-to-r from-orange-500 to-red-500 text-white p-6 rounded-xl shadow-lg">
            <h3 className="text-lg font-semibold">Stock Faible</h3>
            <p className="text-3xl font-bold">{stats.low_stock_count || 0}</p>
          </div>
        </div>

        {/* Actions */}
        <div className="mb-8">
          <button
            onClick={() => setShowAddForm(true)}
            className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-8 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
          >
            ➕ Ajouter un Composant
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Add/Edit Form */}
        {showAddForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-8 rounded-2xl shadow-2xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
              <h2 className="text-2xl font-bold mb-6 text-gray-800">
                {editingComponent ? 'Modifier le Composant' : 'Ajouter un Composant'}
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="relative">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    onKeyDown={(e) => handleKeyDown(e, 'name')}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                    onFocus={(e) => filterSuggestions(e.target.value, 'name')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Tapez le nom du composant..."
                    required
                  />
                  
                  {/* Suggestions dropdown */}
                  {showSuggestions && suggestions.length > 0 && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                      <div className="p-2 text-xs text-gray-500 border-b">
                        💡 Composants similaires trouvés - cliquez pour ajouter de la quantité
                      </div>
                      {suggestions.map((suggestion, index) => (
                        <div
                          key={suggestion.id}
                          className={`p-3 cursor-pointer border-b border-gray-100 hover:bg-blue-50 suggestion-item ${
                            index === activeSuggestion ? 'bg-blue-50 suggestion-active' : ''
                          }`}
                          onClick={() => handleSuggestionClick(suggestion)}
                        >
                          <div className="flex items-center space-x-3">
                            <img 
                              src={suggestion.image_url || COMPONENT_IMAGES[0]} 
                              alt={suggestion.name}
                              className="w-10 h-10 object-cover rounded"
                            />
                            <div className="flex-1">
                              <div className="font-medium text-gray-900">{suggestion.name}</div>
                              <div className="text-sm text-gray-500">Réf: {suggestion.reference}</div>
                              <div className="text-xs text-gray-400">Stock: {suggestion.quantity} • {suggestion.unit_price}€</div>
                            </div>
                            <div className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                              +Stock
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                
                <div className="relative">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Référence</label>
                  <input
                    type="text"
                    value={formData.reference}
                    onChange={(e) => handleInputChange('reference', e.target.value)}
                    onKeyDown={(e) => handleKeyDown(e, 'reference')}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                    onFocus={(e) => filterSuggestions(e.target.value, 'reference')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Tapez la référence du composant..."
                    required
                  />
                  
                  {/* Suggestions dropdown for reference */}
                  {showSuggestions && suggestions.length > 0 && formData.reference.length >= 2 && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                      <div className="p-2 text-xs text-gray-500 border-b">
                        💡 Composants similaires trouvés - cliquez pour ajouter de la quantité
                      </div>
                      {suggestions.map((suggestion, index) => (
                        <div
                          key={suggestion.id}
                          className={`p-3 cursor-pointer border-b border-gray-100 hover:bg-blue-50 suggestion-item ${
                            index === activeSuggestion ? 'bg-blue-50 suggestion-active' : ''
                          }`}
                          onClick={() => handleSuggestionClick(suggestion)}
                        >
                          <div className="flex items-center space-x-3">
                            <img 
                              src={suggestion.image_url || COMPONENT_IMAGES[0]} 
                              alt={suggestion.name}
                              className="w-10 h-10 object-cover rounded"
                            />
                            <div className="flex-1">
                              <div className="font-medium text-gray-900">{suggestion.name}</div>
                              <div className="text-sm text-gray-500">Réf: {suggestion.reference}</div>
                              <div className="text-xs text-gray-400">Stock: {suggestion.quantity} • {suggestion.unit_price}€</div>
                            </div>
                            <div className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                              +Stock
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows="3"
                    placeholder="Description détaillée du composant..."
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Quantité</label>
                    <input
                      type="number"
                      value={formData.quantity}
                      onChange={(e) => setFormData({...formData, quantity: parseInt(e.target.value) || 0})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      min="0"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Prix Unitaire (€)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.unit_price}
                      onChange={(e) => setFormData({...formData, unit_price: parseFloat(e.target.value) || 0})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      min="0"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie</label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({...formData, category: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="General">Général</option>
                      <option value="Resistors">Résistances</option>
                      <option value="Capacitors">Condensateurs</option>
                      <option value="Inductors">Inductances</option>
                      <option value="Semiconductors">Semi-conducteurs</option>
                      <option value="ICs">Circuits Intégrés</option>
                      <option value="Connectors">Connecteurs</option>
                      <option value="Mechanical">Mécanique</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Stock Minimum</label>
                    <input
                      type="number"
                      value={formData.minimum_stock}
                      onChange={(e) => setFormData({...formData, minimum_stock: parseInt(e.target.value) || 0})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      min="0"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">URL Image (optionnel)</label>
                  <input
                    type="url"
                    value={formData.image_url}
                    onChange={(e) => setFormData({...formData, image_url: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Laissez vide pour une image aléatoire"
                  />
                </div>
                <div className="flex gap-4 pt-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-lg font-semibold hover:shadow-lg transform hover:scale-105 transition-all duration-200 disabled:opacity-50"
                  >
                    {loading ? 'En cours...' : (editingComponent ? 'Modifier' : 'Ajouter')}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="flex-1 bg-gray-500 text-white py-3 rounded-lg font-semibold hover:bg-gray-600 transition-colors duration-200"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Quantity Addition Dialog */}
        {showQuantityDialog && selectedComponent && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-8 rounded-2xl shadow-2xl max-w-md w-full mx-4">
              <div className="text-center mb-6">
                <div className="w-16 h-16 mx-auto mb-4 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-2xl">📦</span>
                </div>
                <h2 className="text-2xl font-bold text-gray-800 mb-2">Ajouter du Stock</h2>
                <p className="text-gray-600">
                  Composant: <span className="font-semibold">{selectedComponent.name}</span>
                </p>
                <p className="text-sm text-gray-500">
                  Stock actuel: {selectedComponent.quantity} • Réf: {selectedComponent.reference}
                </p>
              </div>
              
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Quantité à ajouter
                </label>
                <input
                  type="number"
                  value={quantityToAdd}
                  onChange={(e) => setQuantityToAdd(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center text-xl font-semibold"
                  placeholder="0"
                  min="1"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleQuantityAddition();
                    } else if (e.key === 'Escape') {
                      cancelQuantityDialog();
                    }
                  }}
                />
              </div>
              
              <div className="flex gap-4">
                <button
                  onClick={handleQuantityAddition}
                  className="flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white py-3 rounded-lg font-semibold hover:shadow-lg transform hover:scale-105 transition-all duration-200"
                >
                  ✅ Ajouter
                </button>
                <button
                  onClick={cancelQuantityDialog}
                  className="flex-1 bg-gray-500 text-white py-3 rounded-lg font-semibold hover:bg-gray-600 transition-colors duration-200"
                >
                  Annuler
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Components Grid */}
        {loading && !showAddForm ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {components.map((component) => {
              const stockStatus = getStockStatus(component);
              const stockColor = getStockColor(stockStatus);

              return (
                <div key={component.id} className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 overflow-hidden">
                  {/* Component Image */}
                  <div className="relative h-48 bg-gray-100">
                    <img
                      src={component.image_url || COMPONENT_IMAGES[0]}
                      alt={component.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.src = COMPONENT_IMAGES[0];
                      }}
                    />
                    <div className={`absolute top-3 right-3 px-3 py-1 rounded-full text-sm font-semibold ${stockColor}`}>
                      {component.quantity} pcs
                    </div>
                  </div>

                  {/* Component Info */}
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="text-xl font-bold text-gray-800 line-clamp-1">{component.name}</h3>
                      <span className="text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                        {component.category}
                      </span>
                    </div>
                    
                    <p className="text-gray-600 text-sm mb-2">Réf: {component.reference}</p>
                    <p className="text-gray-700 mb-4 line-clamp-2">{component.description}</p>
                    
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-2xl font-bold text-green-600">{component.unit_price}€</span>
                      <span className="text-sm text-gray-500">Min: {component.minimum_stock}</span>
                    </div>

                    {/* Quantity Controls */}
                    <div className="flex items-center justify-between mb-4">
                      <button
                        onClick={() => updateQuantity(component.id, -1)}
                        className="w-10 h-10 bg-red-500 text-white rounded-full font-bold hover:bg-red-600 transition-colors duration-200 flex items-center justify-center"
                        disabled={component.quantity === 0}
                      >
                        −
                      </button>
                      <span className="font-bold text-lg px-4">{component.quantity}</span>
                      <button
                        onClick={() => updateQuantity(component.id, 1)}
                        className="w-10 h-10 bg-green-500 text-white rounded-full font-bold hover:bg-green-600 transition-colors duration-200 flex items-center justify-center"
                      >
                        +
                      </button>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(component)}
                        className="flex-1 bg-blue-500 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-600 transition-colors duration-200"
                      >
                        ✏️ Modifier
                      </button>
                      <button
                        onClick={() => handleDelete(component.id)}
                        className="flex-1 bg-red-500 text-white py-2 px-4 rounded-lg font-medium hover:bg-red-600 transition-colors duration-200"
                      >
                        🗑️ Supprimer
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Empty State */}
        {!loading && components.length === 0 && (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📦</div>
            <h3 className="text-2xl font-bold text-gray-700 mb-2">Aucun composant trouvé</h3>
            <p className="text-gray-500 mb-6">Ajoutez votre premier composant électronique pour commencer!</p>
            <button
              onClick={() => setShowAddForm(true)}
              className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-8 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
            >
              ➕ Ajouter un Composant
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;