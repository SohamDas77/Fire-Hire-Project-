import re
import json

class CVParser:
    """
    Automated CV Information Extraction Pipeline.
    As per the FairHire+ proposal (Methodology A: Data Collection and Preprocessing), 
    this module acts as the AI Agent (e.g., Gemini AI) to extract essential candidate 
    information such as skills, education, experience, and qualifications, converting 
    unstructured CVs into a structured dataset.
    """
    
    @staticmethod
    def parse_text(text: str) -> dict:
        text_lower = text.lower()
        
        # 1. Experience Extraction
        exp_years = 0
        exp_match = re.search(r'(\d+)\+?\s*(?:years?|yrs?)\s*(?:of\s*)?(?:experience|exp)', text_lower)
        if exp_match:
            exp_years = int(exp_match.group(1))
                
        # 2. Education Tier Extraction
        education = "Bachelor"
        if any(term in text_lower for term in ['phd', 'doctorate', 'ph.d']):
            education = "PhD"
        elif any(term in text_lower for term in ['master', 'm.sc', 'm.s', 'm.tech', 'mba']):
            education = "Master"
        elif any(term in text_lower for term in ['bachelor', 'b.sc', 'b.s', 'b.tech', 'b.a']):
            education = "Bachelor"
        elif 'diploma' in text_lower:
            education = "Diploma"
            
        # 3. Technical Skills Extraction
        skill_keywords = [
            'python', 'javascript', 'react', 'node', 'flask', 'django', 'sql', 'postgresql',
            'machine learning', 'ai', 'aws', 'docker', 'kubernetes', 'java', 'c++', 'git',
            'scikit-learn', 'tensorflow', 'pytorch', 'html', 'css', 'agile', 'rest api'
        ]
        detected_skills = [skill.title() for skill in skill_keywords if skill in text_lower]
        skills_count = len(detected_skills)
        
        # 4. Certification Count
        certs_count = len(re.findall(r'\b(certified|certification|certificate|license)\b', text_lower))
        
        # Compute automated objective skill match score (0-100 scale)
        # Stricter scoring: 6 pts per year exp (capped 30), 5 pts per skill (capped 30), education up to 15, certs up to 10
        edu_points = {"PhD": 15, "Master": 10, "Bachelor": 7, "Diploma": 3}.get(education, 5)
        skills_score = min(skills_count * 5, 30)
        exp_score = min(exp_years * 6, 30)
        cert_score = min(certs_count * 5, 10)
        total_obj_score = min(100, exp_score + skills_score + edu_points + cert_score)
        
        # Penalty: if very few skills detected, cap the score
        if skills_count <= 2:
            total_obj_score = min(total_obj_score, 45)
        elif skills_count <= 4:
            total_obj_score = min(total_obj_score, 65)
        
        return {
            "parsed_skills": detected_skills,
            "skills_count": skills_count,
            "years_experience": exp_years,
            "education": education,
            "certifications_count": certs_count,
            "objective_skill_score": round(total_obj_score, 1)
        }
