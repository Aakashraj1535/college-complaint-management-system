# College Complaint Management System

A comprehensive web-based complaint management system designed for **EEC, SRM RMP** college to streamline student complaints and faculty responses through role-based dashboards and category specialization.

## 🎯 Project Overview

### Problem Statement
- Students lacked an organized way to submit and track complaints
- Faculty couldn't efficiently manage complaints in their expertise areas  
- Administrators had no systematic oversight of complaint resolution
- No accountability or tracking mechanism for institutional improvements

### Solution
A modern web application with three distinct user roles:
- **Students**: Submit, track, and rate complaint resolutions
- **Faculty**: Manage complaints in their specialization categories
- **Administrators**: Complete system oversight and user management

## ✨ Key Features

### 🔐 Security & Authentication
- **Email Domain Restriction**: Only `@eec.srmrmp.edu.in` emails allowed
- **Role-Based Access Control**: Secure data access based on user roles
- **Row Level Security**: Database-level security policies

### 📱 User Dashboards

#### Student Dashboard
- Submit complaints with category selection
- Upload attachments (images, videos, documents)
- Track complaint status in real-time
- View complaint history and timeline
- Rate faculty response quality
- Anonymous complaint option

#### Faculty Dashboard
- **Category Specialization**: Choose expertise areas (IT Services, Canteen & Mess, etc.)
- **Smart Routing**: Only see complaints in specialization area
- Update complaint status and add comments
- Real-time notifications for new complaints
- Category-specific analytics and reporting

#### Admin Dashboard
- Complete system overview with all complaints
- User management across all roles
- System analytics and performance metrics
- Complaint assignment and reassignment
- Export functionality for institutional reporting

### 🚀 Advanced Features
- **Real-time Updates**: Live status changes across all dashboards
- **Smart Categorization**: Automatic complaint routing to relevant faculty
- **File Upload System**: Secure attachment handling with validation
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Dark/Light Mode**: User preference support

## 🛠️ Technology Stack

### Frontend
- **React 18** with **TypeScript**
- **Tailwind CSS** + **Shadcn/UI** components
- **TanStack Query** for state management
- **React Router** for navigation
- **Vite** for build tooling

### Backend
- **Supabase** (PostgreSQL + Real-time + Auth + Storage)
- **Row Level Security (RLS)** for data protection
- **PostgreSQL Functions** for business logic
- **Real-time Subscriptions** for live updates

### Key Libraries
- **Zod** for form validation
- **React Hook Form** for form management
- **Lucide React** for icons
- **Date-fns** for date formatting

## 🏗️ Architecture

### Database Design
```
Users (Supabase Auth)
├── Profiles (user info + category specialization)
├── User_Roles (role assignment)
└── Complaints
    ├── Complaint_Comments (threaded discussions)
    └── Attachments (file storage)
```

### Security Model
- **Authentication**: Supabase Auth with email domain validation
- **Authorization**: Role-based access with RLS policies
- **Data Isolation**: Users only access authorized data
- **File Security**: Secure upload with type/size validation

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Supabase account

### Installation
```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/college-complaint-management-system.git
cd college-complaint-management-system

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Add your Supabase credentials to .env

# Start development server
npm run dev
```

### Database Setup
1. Create new Supabase project
2. Run the migration files in `supabase/migrations/` 
3. Update `.env` with your Supabase credentials

## 📊 Project Highlights

### Innovation: Category-Based Faculty Specialization
Instead of generic department assignment, faculty choose specific complaint categories they specialize in:
- **Expert Handling**: Complaints go to faculty with relevant expertise
- **Faster Resolution**: Specialized knowledge leads to quicker solutions
- **Balanced Workload**: Multiple faculty can handle different categories

### Technical Achievements
- **Real-time Collaboration**: Live updates using WebSocket connections
- **Smart Routing**: Automatic complaint assignment based on category
- **Enterprise Security**: Multi-layer validation and access control
- **Performance Optimization**: Efficient queries with caching strategies

### User Experience
- **Intuitive Interfaces**: Role-specific dashboards optimized for each user type
- **Progressive Forms**: Step-by-step complaint submission process
- **Visual Feedback**: Clear status indicators and loading states
- **Accessibility**: WCAG compliant design for inclusive access

## 🎯 Demo Accounts

For testing purposes:
- **Student**: `student.demo@eec.srmrmp.edu.in` / `password123`
- **Faculty**: `faculty.demo@eec.srmrmp.edu.in` / `password123`
- **Admin**: `admin.demo@eec.srmrmp.edu.in` / `password123`

## 📈 Future Enhancements

### Phase 2 Features
- Mobile application (React Native)
- AI-powered complaint categorization
- SMS notifications for urgent complaints
- Advanced analytics dashboard

### Integration Possibilities
- College ERP system integration
- Email notification system
- Calendar integration for follow-ups
- Business intelligence reporting

## 🤝 Contributing

This project was developed as part of academic coursework for EEC, SRM RMP. 

### Development Process
- **Requirements Analysis**: Identified institutional needs
- **System Design**: Architected role-based solution
- **Implementation**: Built with modern web technologies
- **Testing**: Comprehensive testing across user roles
- **Deployment**: Production-ready with security best practices

## 📞 Contact

**Developer**: [Your Name]  
**Institution**: EEC, SRM RMP  
**Email**: [your.email@eec.srmrmp.edu.in]  
**Project Type**: Academic Project / Institutional Solution

---

## 🏆 Project Impact

This system addresses real institutional challenges and demonstrates:
- **Full-stack development** proficiency
- **Database design** and optimization skills
- **User experience** design capabilities
- **Security implementation** best practices
- **Real-world problem solving** approach

**Built for EEC, SRM RMP College - Transforming institutional complaint management through technology.**