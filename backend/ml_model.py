import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
import joblib
import os

class CandidateClassifier:
    """
    Multi-class Machine Learning Predictor for FairHire+.
    Classifies candidates into: 'Hired', 'Pending', or 'Not-Hired'
    using objective technical and performance metrics.
    """
    
    MODEL_PATH = os.path.join(os.path.dirname(__file__), 'fairhire_model.joblib')
    CLASSES = ['Not-Hired', 'Pending', 'Hired']
    
    def __init__():
        pass
        
    @classmethod
    def edu_to_numeric(cls, edu: str) -> int:
        mapping = {"Diploma": 1, "Bachelor": 2, "Master": 3, "PhD": 4}
        return mapping.get(edu, 2)
        
    @classmethod
    def train_initial_model(cls):
        """Train a robust multi-class Random Forest model with synthetic recruitment dataset."""
        np.random.seed(42)
        n_samples = 600
        
        # Features: [years_experience, objective_skill_score, skills_count, edu_numeric, domain_score]
        exp = np.random.uniform(0, 15, n_samples)
        obj_score = np.random.uniform(30, 100, n_samples)
        skills = np.random.randint(1, 12, n_samples)
        edu = np.random.choice([1, 2, 3, 4], size=n_samples, p=[0.1, 0.5, 0.3, 0.1])
        domain_score = np.random.uniform(40, 100, n_samples)
        
        # Synthetic composite score formula for ground truth label generation
        composite = (exp * 3) + (obj_score * 0.4) + (skills * 2.5) + (edu * 5) + (domain_score * 0.35)
        
        labels = []
        for val in composite:
            if val >= 72:
                labels.append(2) # Hired
            elif val >= 54:
                labels.append(1) # Pending
            else:
                labels.append(0) # Not-Hired
                
        X = pd.DataFrame({
            'years_experience': exp,
            'objective_skill_score': obj_score,
            'skills_count': skills,
            'edu_numeric': edu,
            'domain_score': domain_score
        })
        y = np.array(labels)
        
        clf = RandomForestClassifier(n_estimators=100, random_state=42, max_depth=6)
        clf.fit(X, y)
        
        joblib.dump(clf, cls.MODEL_PATH)
        return clf

    @classmethod
    def retrain_model(cls):
        """
        Simulate AI Model Retraining Pipeline.
        In a real scenario, this would load audited candidates and retrain the model.
        For now, it re-generates the initial model to simulate the process.
        """
        # Simulating retraining process
        cls.train_initial_model()
        return {"status": "success", "message": "Model retrained successfully with updated recruitment data."}

    @classmethod
    def get_model(cls):
        if not os.path.exists(cls.MODEL_PATH):
            return cls.train_initial_model()
        try:
            return joblib.load(cls.MODEL_PATH)
        except Exception:
            return cls.train_initial_model()

    @classmethod
    def predict(cls, years_experience: float, objective_skill_score: float, 
                skills_count: int, education: str, domain_score: float) -> dict:
        """
        Predict hiring status for a single candidate profile.
        Returns predicted label, probability distribution, and feature importance.
        """
        model = cls.get_model()
        edu_num = cls.edu_to_numeric(education)
        
        input_df = pd.DataFrame([{
            'years_experience': float(years_experience),
            'objective_skill_score': float(objective_skill_score),
            'skills_count': int(skills_count),
            'edu_numeric': int(edu_num),
            'domain_score': float(domain_score)
        }])
        
        probs = model.predict_proba(input_df)[0]
        pred_idx = int(np.argmax(probs))
        predicted_status = cls.CLASSES[pred_idx]
        
        prob_dict = {
            cls.CLASSES[i]: round(float(probs[i]), 3) for i in range(len(cls.CLASSES))
        }
        
        return {
            "predicted_status": predicted_status,
            "prediction_probabilities": prob_dict,
            "confidence_score": round(float(np.max(probs)) * 100, 1)
        }
