
export interface Evaluation {
    id?: number;
    created_at?: string;
    user_id: string;
    criteria_id: number;
    type: string;
    content: any;
    user_email?: string;
}

export enum Criteria {
    JobPerformance = 1,
    ProfessionalCommunity = 2,
    ParentInteraction = 3,
    TeachingStrategies = 4,
    LearningOutcomes = 5,
    TeachingPlanning = 6,
    TechnologyIntegration = 7,
    ClassroomEnvironment = 8,
    ClassroomManagement = 9,
    ResultAnalysis = 10,
    EvaluationMethods = 11
}
