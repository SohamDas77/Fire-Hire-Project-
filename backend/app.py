# pyrefly: ignore [missing-import]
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

import json

DB_FILE = os.path.join(os.path.dirname(__file__), 'data.json')

def load_db():
    if os.path.exists(DB_FILE):
        try:
            with open(DB_FILE, 'r') as f:
                return json.load(f)
        except Exception:
            pass
    return {
        "jobs": [],
        "candidates": [],
        "audit_logs": []
    }

DATABASE = load_db()

def save_db():
    with open(DB_FILE, 'w') as f:
        json.dump(DATABASE, f, indent=4)

def log_audit_event(action: str, details: str, user_role: str = "HR Manager"):
    DATABASE["audit_logs"].append({
        "id": str(uuid.uuid4()),
        "timestamp": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "user_role": user_role,
        "action": action,
        "details": details
    })
    save_db()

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
            "requirements": data.get("requirements", ""),
            "active": True
        }
        DATABASE["jobs"].append(new_job)
        log_audit_event("CREATE_JOB", f"Created job post: {new_job['title']}")
        return jsonify(new_job), 201
    return jsonify(DATABASE["jobs"])

@app.route('/api/jobs/<job_id>', methods=['PUT'])
def update_job(job_id):
    data = request.json or {}
    job = next((j for j in DATABASE["jobs"] if j["id"] == job_id), None)
    if not job:
        return jsonify({"error": "Job not found"}), 404
    
    # Toggle active status
    if "active" in data:
        job["active"] = data["active"]
        action = "REACTIVATE_JOB" if data["active"] else "DEACTIVATE_JOB"
        log_audit_event(action, f"Job '{job['title']}' {'reactivated' if data['active'] else 'deactivated'} by HR.")
    
    # Update requirements
    if "requirements" in data:
        job["requirements"] = data["requirements"]
        log_audit_event("UPDATE_JOB", f"Requirements updated for job '{job['title']}'.")
    
    return jsonify(job)

@app.route('/api/candidates', methods=['GET'])
def get_candidates():
    return jsonify(DATABASE["candidates"])

@app.route('/api/candidates/upload-cv', methods=['POST'])
def parse_and_create_candidate():
    name = request.form.get("name", "Applicant Candidate")
    email = request.form.get("email", "candidate@example.com")
    job_id = request.form.get("job_id", DATABASE["jobs"][0]["id"] if DATABASE["jobs"] else "job-101")
    domain_score = float(request.form.get("domain_score", 75.0))
    
    file = request.files.get("file")
    if not file or not file.filename.lower().endswith('.pdf'):
        return jsonify({"error": "A PDF file is required"}), 400
        
    import PyPDF2
    try:
        pdf_reader = PyPDF2.PdfReader(file)
        cv_text = ""
        for page in pdf_reader.pages:
            extracted = page.extract_text()
            if extracted:
                cv_text += extracted + "\n"
    except Exception as e:
        return jsonify({"error": f"Failed to parse PDF: {str(e)}"}), 400
        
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
    save_db()
    return jsonify({"message": "Data repository cleared successfully."})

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
