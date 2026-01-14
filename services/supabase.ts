
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ddmehbvinvugqmiwmoct.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkbWVoYnZpbnZ1Z3FtaXdtb2N0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgxMzUxODYsImV4cCI6MjA4MzcxMTE4Nn0.7vlC-4Dex949o_47C927Iqc3PDFBsk6Psd4l7RdMttE';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// نظام التخزين المحلي للاحتياط
const LOCAL_STORAGE_KEY = 'evaluations_backup';

const getLocalEvaluations = () => {
    const data = localStorage.getItem(LOCAL_STORAGE_KEY);
    return data ? JSON.parse(data) : [];
};

const saveToLocal = (evaluation: any) => {
    const data = getLocalEvaluations();
    data.unshift({ ...evaluation, id: Date.now(), created_at: new Date().toISOString() });
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
};

export const saveEvaluation = async (evaluation: any) => {
    try {
        const { data, error } = await supabase
            .from('evaluations')
            .insert([evaluation]);
        
        if (error) {
            console.error("Supabase error, saving locally:", error);
            saveToLocal(evaluation);
            return { local: true };
        }
        return data;
    } catch (e) {
        saveToLocal(evaluation);
        return { local: true };
    }
};

export const fetchEvaluations = async () => {
    try {
        const { data, error } = await supabase
            .from('evaluations')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (error) {
            console.warn("Table not found or connection error, using local data.");
            return getLocalEvaluations();
        }
        return data || getLocalEvaluations();
    } catch (e) {
        return getLocalEvaluations();
    }
};
