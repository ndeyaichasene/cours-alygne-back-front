Q1:localhost/test/cours la route ne necessite pas d'authentification affiche l'ensemble des cours avec pagination 2 cours par page

Q3:
{
    "success": true,
    "cours": [
        {
            "id": "90a233e7-6f7f-4b81-83b4-7f92c572444a",
            "title": "Introduction à JavaScript",
            "description": "Apprendre les fondamentaux de JavaScript avec des exercices pratiques avec le coach Aly.",
            "teacherId": "008ddc50-b4fd-4dd9-a286-d1b96e93c23d",
            "status": "PUBLIE",
            "created_at": "2026-11-16T16:01:51.000Z",
            "updated_at": "2026-11-17T07:32:46.000Z"
        },
        {
            "id": "4b9b0a4c-e2c4-4fec-be2f-fe332c52e294",
            "title": "Introduction à TypeScript",
            "description": "Apprendre les bases de TypeScript.",
            "teacherId": "008ddc50-b4fd-4dd9-a286-d1b96e93c23d",
            "status": "PUBLIE",
            "created_at": "2026-11-16T14:36:06.000Z",
            "updated_at": "2026-11-18T09:29:55.000Z"
        }
    ],
    "extra": {
        "page": 1,
        "per_page": 2,
        "total": 2,
        "total_pages": 1
    }
    "user":{
        info user sauf password
    }
}

Q3:page minimum 1
perpage 1 a 51 default 1
ajouter search

{
    "success": true,
    "cours": [
        {
            "id": "90a233e7-6f7f-4b81-83b4-7f92c572444a",
            "title": "Introduction à JavaScript",
            "description": "Apprendre les fondamentaux de JavaScript avec des exercices pratiques avec le coach Aly.",
            "teacherId": "008ddc50-b4fd-4dd9-a286-d1b96e93c23d",
            "status": "PUBLIE",
            "created_at": "2026-11-16T16:01:51.000Z",
            "updated_at": "2026-11-17T07:32:46.000Z"
        },
        {
            "id": "4b9b0a4c-e2c4-4fec-be2f-fe332c52e294",
            "title": "Introduction à TypeScript",
            "description": "Apprendre les bases de TypeScript.",
            "teacherId": "008ddc50-b4fd-4dd9-a286-d1b96e93c23d",
            "status": "PUBLIE",
            "created_at": "2026-11-16T14:36:06.000Z",
            "updated_at": "2026-11-18T09:29:55.000Z"
        }
    ],
    "extra": {
        "page": 1,
        "per_page": 2,
        "total": 2,
        "total_pages": 1
    },
    "user":{
        info user sauf password
    },
  
}

Q4: ajouter colonne category enum ("dev","data","other")
et dans le filtre de recherche search juste dans le cote search pas dans la base je peux rechercher par dev ou data ou other ou 1 , 2 ou 3 et 1 correspond a dev et 2 a data et 3 a other


Q5:
POST :http://localhost:3000/test/cours/:idCourse/enrols

on a un nouveau cours on attache les etudiants qui existe deja dans le cours
Body:{
    idCourse (id cour enrolle recupere dans l'url)
    idStudents:[1,2,3,4,...] (id etudiant enrolle)
}

reponse
{
    succes: true,
    message: "Netudiant,ajouter au cours nomCours"
}

avec transaction 
association many to many

role
teacher peut le faire si c'est son cours et pour l'admin pour n'importe quelle cours

un etudiant ne peut pas etre 2 fois dans un seul cours


mes questions pour ma comprehension
Q1:pourquoi dans enrollment.model il y a hooks et il sert a quoi

Q2:pourquoi le enrollment.route.test.ts s'il n'est pas obligatoire on l'enleve

Q3: pourquoi dans enrollment.controller vous avvez mis 2 succes

suggestion : au lieu des test inserons dans la base et je pense meme que j'ai deja des apprenants dans la base tu en pense quoi


comment ajouter des apprenant a une cours

