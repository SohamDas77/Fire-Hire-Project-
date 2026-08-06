from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import uuid
import datetime

from cv_parser import CVParser
from ml_model import CandidateClassifier
from bias_detector import BiasDetector

app = Flask(__name__)
CORS(app)

# In-memory structured repository for initial prototype / demonstration
DATABASE = {
    "jobs": [],
    "candidates": [],
    "audit_logs": []
}

def log_audit_event(action: str, details: str, user_role: str = "HR Manager"):
    DATABASE["audit_logs"].append({
        "id": str(uuid.uuid4()),
        "timestamp": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "user_role": user_role,
        "action": action,
        "details": details
    })

def seed_sample_data():
    if len(DATABASE["jobs"]) > 0:
        return
        
    job_id = "job-101"
    DATABASE["jobs"].append({
        "id": job_id,
        "title": "Senior AI & Full-Stack Engineer",
        "department": "Engineering & Innovation",
        "location": "Dhaka / Remote",
        "requirements": "5+ years exp in Python, React, Flask, Machine Learning, PostgreSQL"
    })
    
    # Pre-populate sample candidates with diverse scores to showcase True Positives, Discrepancies, and True Negatives
    sample_candidates = [
        {
            "id": "cand-001",
            "job_id": job_id,
            "name": "Nabanita Prapti",
            "email": "nabanita@example.com",
            "years_experience": 6,
            "education": "Master",
            "parsed_skills": ["Python", "Flask", "React", "Machine Learning", "SQL", "Git"],
            "skills_count": 6,
            "objective_skill_score": 88.0,
            "domain_score": 92.0,
            "human_decision": "Hired",
            "human_score": 90.0,
            "human_notes": "Exceptional technical problem-solving and domain expertise.",
            "human_evaluator": "Interview Board Alpha",
            "ai_prediction": "Hired",
            "ai_confidence": 94.5,
            "status": "Cleared for Recruitment",
            "flagged_for_review": False,
            "classification_type": "True Positive"
        },
        {
            "id": "cand-002",
            "job_id": job_id,
            "name": "Soham Das",
            "email": "soham@example.com",
            "years_experience": 5,
            "education": "Bachelor",
            "parsed_skills": ["Python", "React", "Node", "Docker", "REST API", "Git"],
            "skills_count": 6,
            "objective_skill_score": 82.0,
            "domain_score": 88.0,
            "human_decision": "Hired",
            "human_score": 85.0,
            "human_notes": "Strong full-stack capability and software design skills.",
            "human_evaluator": "Interview Board Alpha",
            "ai_prediction": "Hired",
            "ai_confidence": 91.2,
            "status": "Cleared for Recruitment",
            "flagged_for_review": False,
            "classification_type": "True Positive"
        },
        {
            "id": "cand-003",
            "job_id": job_id,
            "name": "Amina Rahman",
            "email": "amina@example.com",
            "years_experience": 3,
            "education": "Bachelor",
            "parsed_skills": ["Python", "Flask", "HTML", "CSS"],
            "skills_count": 4,
            "objective_skill_score": 62.0,
            "domain_score": 78.0,
            "human_decision": "Not-Hired",
            "human_score": 65.0,
            "human_notes": "Panel felt experience level was slightly below senior tier.",
            "human_evaluator": "Interview Board Beta",
            "ai_prediction": "Hired",
            "ai_confidence": 76.4,
            "status": "Flagged for Bias Re-evaluation",
            "flagged_for_review": True,
            "classification_type": "False Negative (Human Strict / AI Favorable)"
        },
        {
            "id": "cand-004",
            "job_id": job_id,
            "name": "Tanvir Hossain",
            "email": "tanvir@example.com",
            "years_experience": 4,
            "education": "Master",
            "parsed_skills": ["JavaScript", "React", "Node", "REST API"],
            "skills_count": 4,
            "objective_skill_score": 70.0,
            "domain_score": 65.0,
            "human_decision": "Hired",
            "human_score": 78.0,
            "human_notes": "Strong candidate impression during oral interview.",
            "human_evaluator": "Interview Board Beta",
            "ai_prediction": "Pending",
            "ai_confidence": 68.0,
            "status": "Flagged for Bias Re-evaluation",
            "flagged_for_review": True,
            "classification_type": "False Positive (Human Lenient / AI Strict)"
        },
        {
            "id": "cand-005",
            "job_id": job_id,
            "name": "Karim Chowdhury",
            "email": "karim@example.com",
            "years_experience": 1,
            "education": "Diploma",
            "parsed_skills": ["HTML", "CSS"],
            "skills_count": 2,
            "objective_skill_score": 35.0,
            "domain_score": 40.0,
            "human_decision": "Not-Hired",
            "human_score": 40.0,
            "human_notes": "Does not meet basic technical prerequisites.",
            "human_evaluator": "Interview Board Alpha",
            "ai_prediction": "Not-Hired",
            "ai_confidence": 98.0,
            "status": "Rejected",
            "flagged_for_review": False,
            "classification_type": "True Negative"
        }
    ]
    
    DATABASE["candidates"].extend(sample_candidates)
    log_audit_event("SYSTEM_SEED", "Initial FairHire+ recruitment demonstration dataset loaded.")

# Seed initial data on launch
seed_sample_data()

# ----------------- REST ENDPOINTS ----------------- #

@app.route('/')
def home():
    return jsonify({
        "system": "FairHire+ Bias-Conscious AI Recruitment System",
        "status": "Active",
        "version": "1.0.0"
    })

@app.route('/api/jobs', methods=['GET', 'POST'])
def handle_jobs():
    if request.method == 'POST':
        data = request.json or {}
        new_job = {
            "id": f"job-{str(uuid.uuid4())[:8]}",
            "title": data.get("title", "Software Engineer"),
            "department": data.get("department", "Engineering"),
            "location": data.get("location", "Remote"),
            "requirements": data.get("requirements", "")
        }
        DATABASE["jobs"].append(new_job)
        log_audit_event("CREATE_JOB", f"Created job post: {new_job['title']}")
        return jsonify(new_job), 201
    return jsonify(DATABASE["jobs"])

@app.route('/api/candidates', methods=['GET'])
def get_candidates():
    return jsonify(DATABASE["candidates"])

@app.route('/api/candidates/upload-cv', methods=['POST'])
def parse_and_create_candidate():
    data = request.json or {}
    cv_text = data.get("cv_text", "")
    name = data.get("name", "Applicant Candidate")
    email = data.get("email", "candidate@example.com")
    job_id = data.get("job_id", DATABASE["jobs"][0]["id"] if DATABASE["jobs"] else "job-101")
    domain_score = float(data.get("domain_score", 75.0))
    
    parsed = CVParser.parse_text(cv_text)
    
    # Run initial AI prediction
    ai_result = CandidateClassifier.predict(
        years_experience=parsed["years_experience"],
        objective_skill_score=parsed["objective_skill_score"],
        skills_count=parsed["skills_count"],
        education=parsed["education"],
        domain_score=domain_score
    )
    
    candidate = {
        "id": f"cand-{str(uuid.uuid4())[:8]}",
        "job_id": job_id,
        "name": name,
        "email": email,
        "years_experience": parsed["years_experience"],
        "education": parsed["education"],
        "parsed_skills": parsed["parsed_skills"],
        "skills_count": parsed["skills_count"],
        "objective_skill_score": parsed["objective_skill_score"],
        "domain_score": domain_score,
        "human_decision": "Pending",
        "human_notes": "Awaiting interview board evaluation.",
        "human_evaluator": "Unassigned",
        "ai_prediction": ai_result["predicted_status"],
        "ai_confidence": ai_result["confidence_score"],
        "status": "Flagged for Bias Re-evaluation" if ai_result["predicted_status"] != "Pending" else "Pending Board Evaluation",
        "flagged_for_review": True,
        "classification_type": f"Pending Human Assessment (AI: {ai_result['predicted_status']})"
    }
    
    # Evaluate policy
    policy = BiasDetector.evaluate_decision_validation_policy("Pending", ai_result["predicted_status"])
    candidate["status"] = policy["final_status"]
    candidate["classification_type"] = policy["classification_type"]
    candidate["flagged_for_review"] = policy["flagged_for_review"]
    
    DATABASE["candidates"].append(candidate)
    log_audit_event("PARSE_CV", f"Uploaded resume & ran AI extraction for candidate: {name}")
    
    return jsonify(candidate), 201

@app.route('/api/interviews/evaluate', methods=['POST'])
def evaluate_interview():
    data = request.json or {}
    cand_id = data.get("candidate_id")
    human_dec = data.get("human_decision", "Pending") # Hired, Pending, Not-Hired
    notes = data.get("notes", "")
    evaluator = data.get("evaluator", "Interview Board Member")
    human_score = data.get("human_score", None)
    
    candidate = next((c for c in DATABASE["candidates"] if c["id"] == cand_id), None)
    if not candidate:
        return jsonify({"error": "Candidate not found"}), 404
        
    candidate["human_decision"] = human_dec
    candidate["human_notes"] = notes
    candidate["human_evaluator"] = evaluator
    if human_score is not None:
        candidate["human_score"] = float(human_score)
    
    # Re-evaluate True Positive decision validation policy
    policy = BiasDetector.evaluate_decision_validation_policy(human_dec, candidate["ai_prediction"])
    candidate["status"] = policy["final_status"]
    candidate["classification_type"] = policy["classification_type"]
    candidate["flagged_for_review"] = policy["flagged_for_review"]
    
    log_audit_event("SUBMIT_INTERVIEW", f"Interview decision submitted for {candidate['name']}: {human_dec}")
    
    return jsonify(candidate)

@app.route('/api/ai/predict', methods=['POST'])
def trigger_ai_predict():
    data = request.json or {}
    cand_id = data.get("candidate_id")
    
    candidate = next((c for c in DATABASE["candidates"] if c["id"] == cand_id), None)
    if not candidate:
        return jsonify({"error": "Candidate not found"}), 404
        
    ai_result = CandidateClassifier.predict(
        years_experience=candidate["years_experience"],
        objective_skill_score=candidate["objective_skill_score"],
        skills_count=candidate["skills_count"],
        education=candidate["education"],
        domain_score=candidate["domain_score"]
    )
    
    candidate["ai_prediction"] = ai_result["predicted_status"]
    candidate["ai_confidence"] = ai_result["confidence_score"]
    
    # Re-evaluate policy
    policy = BiasDetector.evaluate_decision_validation_policy(candidate["human_decision"], candidate["ai_prediction"])
    candidate["status"] = policy["final_status"]
    candidate["classification_type"] = policy["classification_type"]
    candidate["flagged_for_review"] = policy["flagged_for_review"]
    
    log_audit_event("RUN_AI_PREDICT", f"AI Analyzer predicted status for {candidate['name']}: {ai_result['predicted_status']}")
    
    return jsonify({
        "candidate": candidate,
        "probabilities": ai_result["prediction_probabilities"]
    })

@app.route('/api/fairness/analytics', methods=['GET'])
def get_analytics():
    cm_results = BiasDetector.generate_confusion_matrix(DATABASE["candidates"])
    return jsonify({
        "confusion_matrix": cm_results["matrix"],
        "metrics": cm_results["metrics"],
        "total_candidates": cm_results["total_candidates"],
        "audit_logs": DATABASE["audit_logs"][-15:] # Return recent logs
    })

@app.route('/api/decisions/finalize', methods=['POST'])
def finalize_resolution():
    data = request.json or {}
    cand_id = data.get("candidate_id")
    final_override = data.get("final_decision") # Hired or Rejected
    audit_reason = data.get("reason", "HR Review Board Consensus")
    
    candidate = next((c for c in DATABASE["candidates"] if c["id"] == cand_id), None)
    if not candidate:
        return jsonify({"error": "Candidate not found"}), 404
        
    candidate["status"] = f"Finalized by HR: {final_override}"
    candidate["flagged_for_review"] = False
    candidate["hr_override_reason"] = audit_reason
    
    log_audit_event("HR_RESOLVE_BIAS", f"HR finalized decision for candidate {candidate['name']} to '{final_override}'. Reason: {audit_reason}")
    
    return jsonify(candidate)

@app.route('/api/seed', methods=['POST'])
def reset_seed():
    DATABASE["jobs"].clear()
    DATABASE["candidates"].clear()
    DATABASE["audit_logs"].clear()
    seed_sample_data()
    return jsonify({"message": "Data repository re-seeded successfully."})

@app.route('/api/admin/retrain', methods=['POST'])
def retrain_model():
    data = request.json or {}
    user_role = data.get("user_role", "Administrator")
    
    # Simulate retraining
    result = CandidateClassifier.retrain_model()
    
    log_audit_event("MODEL_RETRAIN", "Triggered AI Candidate Classification Model retraining pipeline.", user_role)
    
    return jsonify({"message": result["message"]})

if __name__ == '__main__':
    app.run(port=5000, debug=True)
