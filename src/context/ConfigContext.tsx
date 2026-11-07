import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api.ts';
import { ComplaintCategory, InstitutionalSettings, Programme } from '../types.ts';

interface ConfigContextType {
  settings: InstitutionalSettings;
  categories: ComplaintCategory[];
  programmes: Programme[];
  levels: string[];
  semesters: string[];
  loading: boolean;
  refreshConfig: () => Promise<void>;
}

const defaultSettings: InstitutionalSettings = {
  institution_name: 'ACCRA TECHNICAL UNIVERSITY',
  department_name: 'INFORMATION SYSTEMS AND TECHNOLOGY DEPARTMENT',
  portal_title: 'ATU Information Systems & Technology Complaint Portal',
  institution_logo_url: '/atu_logo.png',
  privacy_notice:
    'The Information Systems and Technology Department (IST Department) of Accra Technical University collects complaint details solely to investigate and resolve student academic and administrative issues. Submitted statements and evidence are held in strict academic confidence in accordance with ATU student data governance standards and accessible only by designated departmental officers.',
  contact_email: 'ist@atu.edu.gh',
  contact_phone: '+233 (0) 302 683 490',
  email_provider_configured: 'false',
};

const ConfigContext = createContext<ConfigContextType>({
  settings: defaultSettings,
  categories: [],
  programmes: [],
  levels: ['Level 100', 'Level 200', 'Level 300', 'Level 400'],
  semesters: ['First Semester', 'Second Semester'],
  loading: true,
  refreshConfig: async () => {},
});

export const ConfigProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<InstitutionalSettings>(defaultSettings);
  const [categories, setCategories] = useState<ComplaintCategory[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [levels, setLevels] = useState<string[]>([
    'Level 100',
    'Level 200',
    'Level 300',
    'Level 400',
  ]);
  const [semesters, setSemesters] = useState<string[]>([
    'First Semester',
    'Second Semester',
  ]);
  const [loading, setLoading] = useState(true);

  const loadConfig = async () => {
    try {
      const data = await api.public.getConfig();
      setSettings({ ...defaultSettings, ...data.settings });
      setCategories(data.categories || []);
      setProgrammes(data.programmes || []);
      if (data.levels && data.levels.length > 0) setLevels(data.levels);
      if (data.semesters && data.semesters.length > 0) setSemesters(data.semesters);
    } catch (err) {
      console.warn('Could not load public config:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  return (
    <ConfigContext.Provider
      value={{
        settings,
        categories,
        programmes,
        levels,
        semesters,
        loading,
        refreshConfig: loadConfig,
      }}
    >
      {children}
    </ConfigContext.Provider>
  );
};

export const useConfig = () => useContext(ConfigContext);
