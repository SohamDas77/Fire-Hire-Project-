from typing import List, Dict, Any

class BiasDetector:
    """
    Side-by-Side Comparison & Fairness Analytics Module.
    Enforces the True-Positive Only Validation Policy specified in the FairHire+ architecture.
    """
    
    @staticmethod
    def evaluate_decision_validation_policy(human_decision: str, ai_prediction: str) -> Dict[str, Any]:
        """
        Enforces True Positive-Only Validation Policy:
        - True Positive: Both Human Board & AI predict 'Hired' -> Cleared for Recruitment
        - True Negative: Both Human Board & AI predict 'Not-Hired' -> Direct Rejection
        - Discrepancy (FP/FN): Disagreement or Pending -> Marked as Probable Bias Case for Re-evaluation
        """
        h_dec = human_decision.title()
        a_pred = ai_prediction.title()
        
        is_consensus = (h_dec == a_pred)
        
        if h_dec == "Hired" and a_pred == "Hired":
            classification_type = "True Positive"
            final_status = "Cleared for Recruitment"
            bias_risk_level = "Low (Validated Consensus)"
            flagged_for_review = False
        elif h_dec == "Not-Hired" and a_pred == "Not-Hired":
            classification_type = "True Negative"
            final_status = "Rejected"
            bias_risk_level = "Low (Consensus Rejection)"
            flagged_for_review = False
        elif h_dec == "Hired" and a_pred != "Hired":
            classification_type = "False Positive (Human Lenient / AI Strict)"
            final_status = "Flagged for Bias Re-evaluation"
            bias_risk_level = "High (Potential Human Leniency / AI Underscoring)"
            flagged_for_review = True
        elif h_dec != "Hired" and a_pred == "Hired":
            classification_type = "False Negative (Human Strict / AI Favorable)"
            final_status = "Flagged for Bias Re-evaluation"
            bias_risk_level = "High (Potential Human Bias / Omission Error)"
            flagged_for_review = True
        else: # Pending vs Pending or Pending vs Not-Hired etc.
            classification_type = f"Pending Discrepancy ({h_dec} vs {a_pred})"
            final_status = "Flagged for Bias Re-evaluation"
            bias_risk_level = "Medium (Requires Human & Model Alignment)"
            flagged_for_review = True

        return {
            "human_decision": h_dec,
            "ai_prediction": a_pred,
            "is_consensus": is_consensus,
            "classification_type": classification_type,
            "final_status": final_status,
            "bias_risk_level": bias_risk_level,
            "flagged_for_review": flagged_for_review
        }

    @classmethod
    def generate_confusion_matrix(cls, candidate_evaluations: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Calculates multi-class confusion matrix and fairness metrics
        comparing Human Interview Board Decisions (Actual/Reference) vs AI Analyzer (Predicted).
        """
        categories = ["Hired", "Pending", "Not-Hired"]
        matrix = {cat_actual: {cat_pred: 0 for cat_pred in categories} for cat_actual in categories}
        
        total_evaluations = len(candidate_evaluations)
        if total_evaluations == 0:
            return {
                "total_candidates": 0,
                "matrix": matrix,
                "metrics": {
                    "agreement_rate": 0.0,
                    "disagreement_rate": 0.0,
                    "true_positive_count": 0,
                    "true_negative_count": 0,
                    "flagged_bias_cases": 0,
                    "fairness_score": 100.0
                }
            }
            
        tp_count = 0
        tn_count = 0
        flagged_cases = 0
        agreements = 0
        
        for cand in candidate_evaluations:
            human_dec = cand.get("human_decision", "Pending").title()
            ai_pred = cand.get("ai_prediction", "Pending").title()
            
            # Normalize strings to standard categories
            if human_dec not in categories:
                human_dec = "Pending"
            if ai_pred not in categories:
                ai_pred = "Pending"
                
            matrix[human_dec][ai_pred] += 1
            
            policy_result = cls.evaluate_decision_validation_policy(human_dec, ai_pred)
            
            if human_dec == ai_pred:
                agreements += 1
            if policy_result["classification_type"] == "True Positive":
                tp_count += 1
            elif policy_result["classification_type"] == "True Negative":
                tn_count += 1
            if policy_result["flagged_for_review"]:
                flagged_cases += 1
                
        agreement_rate = round((agreements / total_evaluations) * 100, 1)
        disagreement_rate = round(100.0 - agreement_rate, 1)
        fairness_score = round(max(0, 100.0 - (flagged_cases / total_evaluations * 50.0)), 1)
        
        return {
            "total_candidates": total_evaluations,
            "matrix": matrix,
            "metrics": {
                "agreement_rate": agreement_rate,
                "disagreement_rate": disagreement_rate,
                "true_positive_count": tp_count,
                "true_negative_count": tn_count,
                "flagged_bias_cases": flagged_cases,
                "fairness_score": fairness_score
            }
        }
