import { useState, useEffect, useMemo, useCallback } from 'react';
import { format } from 'date-fns';
import { toast } from 'react-hot-toast';
import { BudgetService } from '../../services/api/budgetService';

export const useBudgetAgenda = (user, selectedMonth) => {
  const [agendaItems, setAgendaItems] = useState([]);
  const [newTodo, setNewTodo] = useState('');
  const [agendaForm, setAgendaForm] = useState({
    text: '',
    amount: '',
    category: 'General',
    date: format(new Date(), 'yyyy-MM-dd')
  });
  const [editingItemId, setEditingItemId] = useState(null);

  const fetchAgenda = useCallback(async () => {
    if (user?.id) {
      try {
        const response = await BudgetService.getBudgetAgenda(user.id);
        if (response.success) {
          setAgendaItems(response.data);
        }
      } catch (error) {
        console.error('Failed to fetch agenda items:', error);
        setAgendaItems([]);
      }
    }
  }, [user?.id]);

  useEffect(() => {
    fetchAgenda();
  }, [fetchAgenda]);

  const resetAgendaForm = () => {
    setAgendaForm({
      text: '',
      amount: '',
      category: 'General',
      date: format(new Date(), 'yyyy-MM-dd')
    });
    setEditingItemId(null);
  };

  const handleEditClick = (item) => {
    setAgendaForm({
      text: item.text,
      amount: item.amount || '',
      category: item.category || 'General',
      date: format(new Date(item.date || item.dueDate), 'yyyy-MM-dd')
    });
    setEditingItemId(item.id);
  };

  const toggleTodo = async (id) => {
    const itemToToggle = agendaItems.find(item => item.id === id);
    if (!itemToToggle) return;

    const previousItems = [...agendaItems];
    setAgendaItems(prev => prev.map(item =>
      item.id === id ? { ...item, completed: !item.completed } : item
    ));

    try {
      const response = await BudgetService.updateAgendaItem(id, {
        completed: !itemToToggle.completed
      });
      if (!response.success) {
        setAgendaItems(previousItems);
        toast.error('Failed to update item status');
      }
    } catch (error) {
      setAgendaItems(previousItems);
      toast.error('An error occurred');
    }
  };

  const deleteTodo = async (id) => {
    const previousItems = [...agendaItems];
    setAgendaItems(items => items.filter(item => item.id !== id));

    try {
      const response = await BudgetService.deleteAgendaItem(id);
      if (response.success) {
        toast.success('Agenda item deleted');
      } else {
        setAgendaItems(previousItems);
        toast.error(response.error || 'Failed to delete item');
      }
    } catch (error) {
      setAgendaItems(previousItems);
      toast.error('An error occurred');
    }
  };

  const addTodo = async (e) => {
    if ((e.key === 'Enter' || e.type === 'click') && newTodo.trim() && user?.id) {
      const agendaData = {
        text: newTodo,
        completed: false,
        dueDate: new Date().toISOString(),
        priority: 'medium',
        category: 'general'
      };

      try {
        const response = await BudgetService.createAgendaItem(user.id, agendaData);
        if (response.success) {
          setAgendaItems(prev => [...prev, response.data]);
          setNewTodo('');
          toast.success('Agenda item added');
        } else {
          toast.error(response.error || 'Failed to add item');
        }
      } catch (error) {
        toast.error('An error occurred');
      }
    }
  };

  const addRichAgendaItem = async () => {
    if (!agendaForm.text.trim()) return;

    if (editingItemId) {
      const updates = {
        text: agendaForm.text,
        amount: parseFloat(agendaForm.amount) || 0,
        category: agendaForm.category || 'General',
        dueDate: new Date(agendaForm.date).toISOString()
      };

      try {
        const response = await BudgetService.updateAgendaItem(editingItemId, updates);
        if (response.success) {
          setAgendaItems(prev => prev.map(item => item.id === editingItemId ? response.data : item));
          toast.success('Agenda item updated');
          resetAgendaForm();
        } else {
          toast.error(response.error || 'Failed to update item');
        }
      } catch (error) {
        toast.error('An error occurred');
      }
    } else {
      const newItem = {
        text: agendaForm.text,
        amount: parseFloat(agendaForm.amount) || 0,
        category: agendaForm.category || 'General',
        dueDate: new Date(agendaForm.date).toISOString(),
        priority: 'medium',
        completed: false
      };

      try {
        const response = await BudgetService.createAgendaItem(user.id, newItem);
        if (response.success) {
          setAgendaItems(prev => [...prev, response.data]);
          toast.success('Agenda item added');
          resetAgendaForm();
        } else {
          toast.error(response.error || 'Failed to add item');
        }
      } catch (error) {
        toast.error('An error occurred');
      }
    }
  };

  const groupedAgendaByDate = useMemo(() => {
    const startOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), 1);
    const endOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0);
    startOfMonth.setHours(0, 0, 0, 0);
    endOfMonth.setHours(23, 59, 59, 999);

    const filtered = agendaItems.filter(item => {
      const dateStr = item.date || item.dueDate;
      if (!dateStr) return false;
      const itemDate = new Date(dateStr);
      return itemDate >= startOfMonth && itemDate <= endOfMonth;
    });

    const grouped = {};
    filtered.forEach(item => {
      let dateKey;
      try {
        const dateStr = item.date || item.dueDate;
        dateKey = format(new Date(dateStr), 'yyyy-MM-dd');
      } catch (e) {
        dateKey = format(new Date(), 'yyyy-MM-dd');
      }
      if (!grouped[dateKey]) grouped[dateKey] = [];
      grouped[dateKey].push(item);
    });

    return Object.keys(grouped).sort((a, b) => new Date(b) - new Date(a)).map(dateKey => ({
      date: dateKey,
      formattedDate: format(new Date(dateKey), 'MM/dd/yy'),
      items: grouped[dateKey]
    }));
  }, [agendaItems, selectedMonth]);

  return {
    agendaItems,
    newTodo,
    setNewTodo,
    agendaForm,
    setAgendaForm,
    editingItemId,
    toggleTodo,
    deleteTodo,
    addTodo,
    addRichAgendaItem,
    handleEditClick,
    resetAgendaForm,
    groupedAgendaByDate
  };
};
