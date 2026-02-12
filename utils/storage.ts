import { AIEmployee, ToolDefinition } from '../types';

const KEYS = {
  EMPLOYEES: 'nexus_employees',
  TOOLS: 'nexus_tools',
};

const DEFAULT_TOOLS: ToolDefinition[] = [
  {
    id: 'google-search',
    name: 'googleSearch',
    description: 'Search the web for real-time information using Google Search Grounding.',
    parameters: '{}',
    isBuiltIn: true,
  },
  {
    id: 'calculator',
    name: 'calculator',
    description: 'Perform mathematical calculations.',
    parameters: JSON.stringify({
      type: 'OBJECT',
      properties: {
        expression: {
          type: 'STRING',
          description: 'The mathematical expression to evaluate (e.g., "2 + 2 * 5").'
        }
      },
      required: ['expression']
    }, null, 2)
  }
];

export const Storage = {
  getEmployees: (): AIEmployee[] => {
    try {
      const data = localStorage.getItem(KEYS.EMPLOYEES);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Failed to load employees', e);
      return [];
    }
  },

  saveEmployee: (employee: AIEmployee) => {
    const employees = Storage.getEmployees();
    const index = employees.findIndex(e => e.id === employee.id);
    if (index >= 0) {
      employees[index] = employee;
    } else {
      employees.push(employee);
    }
    localStorage.setItem(KEYS.EMPLOYEES, JSON.stringify(employees));
  },

  deleteEmployee: (id: string) => {
    const employees = Storage.getEmployees().filter(e => e.id !== id);
    localStorage.setItem(KEYS.EMPLOYEES, JSON.stringify(employees));
  },

  getTools: (): ToolDefinition[] => {
    try {
      const data = localStorage.getItem(KEYS.TOOLS);
      if (!data) {
        localStorage.setItem(KEYS.TOOLS, JSON.stringify(DEFAULT_TOOLS));
        return DEFAULT_TOOLS;
      }
      return JSON.parse(data);
    } catch (e) {
      return DEFAULT_TOOLS;
    }
  },

  saveTool: (tool: ToolDefinition) => {
    const tools = Storage.getTools();
    const index = tools.findIndex(t => t.id === tool.id);
    if (index >= 0) {
      tools[index] = tool;
    } else {
      tools.push(tool);
    }
    localStorage.setItem(KEYS.TOOLS, JSON.stringify(tools));
  },

  deleteTool: (id: string) => {
    const tools = Storage.getTools().filter(t => t.id !== id);
    localStorage.setItem(KEYS.TOOLS, JSON.stringify(tools));
  }
};
