import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { CommentSection } from "@/components/complaints/CommentSection";
import { ExportButton } from "@/components/complaints/ExportButton";
import { StatsCard } from "@/components/analytics/StatsCard";
import { ComplaintChart } from "@/components/analytics/ComplaintChart";
import { StatusDistribution } from "@/components/analytics/StatusDistribution";
import { FileText, Clock, CheckCircle, TrendingUp, LogOut, Search, Filter, User, Mail, Calendar, RefreshCw, Eye } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const DEPARTMENTS = [
  "Computer Science & Engineering",
  "Electronics & Communication",
  "Mechanical Engineering", 
  "Civil Engineering",
  "Electrical Engineering",
  "IT Services",
  "Administration",
  "Hostel Management",
  "Library",
  "Sports & Recreation",
  "Canteen & Mess",
  "Security",
  "Maintenance"
];

const AdminDashboard = () => {
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);

  const { data: complaints = [], isLoading, refetch } = useQuery({
    queryKey: ["admin-complaints"],
    queryFn: async () => {
      console.log('=== FETCHING COMPLAINTS ===');
      const { data, error } = await supabase
        .from("complaints")
        .select("id, title, description, category, priority, status, created_at, updated_at, attachments, student_id, department, assigned_by, is_anonymous")
        .order("created_at", { ascending: false })
        .limit(100); // Limit to recent 100 complaints for better performance
      
      if (error) {
        console.error("Error fetching complaints:", error);
        throw error;
      }
      
      console.log('Fetched complaints:', data?.length || 0);
      console.log('Complaints with attachments:', data?.filter(c => c.attachments).length || 0);
      
      // Log first few complaints with attachments for debugging
      const withAttachments = data?.filter(c => c.attachments).slice(0, 3);
      if (withAttachments && withAttachments.length > 0) {
        console.log('Sample complaints with attachments:');
        withAttachments.forEach(c => {
          console.log(`- ${c.id}: ${typeof c.attachments} - ${JSON.stringify(c.attachments).substring(0, 100)}`);
        });
      }
      
      return data || [];
    },
    enabled: !!user,
    staleTime: 30 * 1000, // 30 seconds - shorter for debugging
    cacheTime: 60 * 1000, // 1 minute - shorter for debugging
  });

  const { data: profiles = [] } = useQuery({
    queryKey: ["student-profiles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("user_id, name, email, department");
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
    staleTime: 10 * 60 * 1000, // 10 minutes - profiles don't change often
    cacheTime: 30 * 60 * 1000, // 30 minutes
  });

    // Optimized realtime subscription with debouncing
    useEffect(() => {
      if (!user) return;
      
      let updateTimeout: NodeJS.Timeout;
      
      const channel = supabase
        .channel('admin-complaints-realtime')
        .on('postgres_changes', { 
          event: '*', 
          schema: 'public', 
          table: 'complaints' 
        }, (payload) => {
          // Show toast notification for new complaints only
          if (payload.eventType === 'INSERT') {
            toast({
              title: "New Complaint Received",
              description: `A new complaint has been submitted`,
            });
          }
          
          // Debounce updates to prevent excessive refetches
          clearTimeout(updateTimeout);
          updateTimeout = setTimeout(() => {
            queryClient.invalidateQueries({ queryKey: ['admin-complaints'] });
          }, 2000); // 2 second debounce
        })
        .subscribe();

      return () => { 
        clearTimeout(updateTimeout);
        supabase.removeChannel(channel); 
      };
    }, [user, queryClient, toast]);

  const assignDepartmentMutation = useMutation({
    mutationFn: async ({ complaintId, department }: { complaintId: string; department: string }) => {
      const { error } = await supabase
        .from("complaints")
        .update({ department, assigned_by: user?.id })
        .eq("id", complaintId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Department assigned successfully." });
      queryClient.invalidateQueries({ queryKey: ["admin-complaints"] });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const getStudentProfile = (studentId: string) => {
    return profiles.find(p => p.user_id === studentId);
  };

  const filteredComplaints = complaints.filter(c => {
    const matchesSearch = c.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         c.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    const matchesDepartment = departmentFilter === "all" || c.department === departmentFilter;
    const matchesPriority = priorityFilter === "all" || c.priority === priorityFilter;
    return matchesSearch && matchesStatus && matchesDepartment && matchesPriority;
  });

  const stats = {
    total: complaints.length,
    pending: complaints.filter(c => c.status === "pending").length,
    inProgress: complaints.filter(c => c.status === "in_progress").length,
    completed: complaints.filter(c => c.status === "completed").length,
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      pending: { variant: "secondary", icon: Clock },
      in_progress: { variant: "default", icon: TrendingUp },
      completed: { variant: "default", icon: CheckCircle, className: "bg-success text-success-foreground" },
      issued: { variant: "destructive", icon: Clock },
    };
    const config = variants[status] || variants.pending;
    const Icon = config.icon;
    return <Badge variant={config.variant} className={config.className}><Icon className="h-3 w-3 mr-1" />{status.replace('_', ' ')}</Badge>;
  };

  const getPriorityBadge = (priority: string) => {
    const colors: Record<string, string> = {
      low: "text-muted-foreground",
      medium: "text-warning",
      high: "text-orange-500",
      critical: "text-destructive",
    };
    return <Badge variant="outline" className={colors[priority] || colors.medium}>{priority}</Badge>;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">Admin Dashboard</h1>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <NotificationBell />
            <Button onClick={signOut} variant="ghost" size="sm"><LogOut className="h-4 w-4 mr-2" />Sign Out</Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatsCard title="Total Complaints" value={stats.total} icon={FileText} className="hover:scale-105 transition-transform" />
          <StatsCard title="Pending" value={stats.pending} icon={Clock} className="hover:scale-105 transition-transform" />
          <StatsCard title="In Progress" value={stats.inProgress} icon={TrendingUp} className="hover:scale-105 transition-transform" />
          <StatsCard title="Completed" value={stats.completed} icon={CheckCircle} className="hover:scale-105 transition-transform" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ComplaintChart complaints={complaints} />
          <StatusDistribution complaints={complaints} />
        </div>



        <Card className="glass-card shadow-glow">
          <CardHeader>
            <div className="flex justify-between items-center mb-4">
              <CardTitle>All Complaints</CardTitle>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => refetch()}
                  disabled={isLoading}
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
                <ExportButton complaints={filteredComplaints} filename="all-complaints" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mt-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search complaints..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger><SelectValue placeholder="Filter by status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="issued">Issued</SelectItem>
                </SelectContent>
              </Select>
              <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                <SelectTrigger><SelectValue placeholder="Filter by dept" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {DEPARTMENTS.map(dept => <SelectItem key={dept} value={dept}>{dept}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger><SelectValue placeholder="Filter by priority" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-24 w-full" />)}</div>
            ) : filteredComplaints.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No complaints found.</p>
            ) : (
              <div className="space-y-3">
                <div className="text-xs text-muted-foreground mb-2">
                  Showing {filteredComplaints.length} of {complaints.length} complaints
                  {isLoading && " (Loading...)"}
                </div>
                {filteredComplaints.map(c => {
                  const student = getStudentProfile(c.student_id);
                  // Handle different attachment formats
                  let attachments = [];
                  if (c.attachments) {
                    if (Array.isArray(c.attachments)) {
                      attachments = c.attachments.filter(url => url && typeof url === 'string');
                    } else if (typeof c.attachments === 'string') {
                      try {
                        const parsed = JSON.parse(c.attachments);
                        if (Array.isArray(parsed)) {
                          attachments = parsed.filter(url => url && typeof url === 'string');
                        }
                      } catch (e) {
                        if (c.attachments.startsWith('http')) {
                          attachments = [c.attachments];
                        }
                      }
                    } else if (typeof c.attachments === 'object') {
                      // Handle object format
                      const values = Object.values(c.attachments);
                      attachments = values.filter(url => url && typeof url === 'string' && url.startsWith('http'));
                    }
                  }
                  return (
                    <div key={c.id} className="p-5 rounded-lg border bg-card hover:bg-accent/50 transition-all hover:shadow-md">
                      <div className="flex justify-between items-start mb-3">
                          <div className="flex-1">
                          <h3 className="font-semibold text-lg mb-2">{c.title}</h3>
                          <div className="flex flex-wrap items-center gap-3 text-sm mb-2">
                            {student && (
                              <>
                                <div className="flex items-center gap-1.5 text-foreground bg-primary/10 px-2 py-1 rounded">
                                  <User className="h-3.5 w-3.5" />
                                  <span className="font-medium">{student.name || 'N/A'}</span>
                                </div>
                                {student.email && (
                                  <div className="flex items-center gap-1.5 text-muted-foreground">
                                    <Mail className="h-3.5 w-3.5" />
                                    <span>{student.email}</span>
                                  </div>
                                )}
                              </>
                            )}
                            {c.is_anonymous && (
                              <Badge variant="secondary" className="bg-muted">Anonymous Complaint</Badge>
                            )}
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <Calendar className="h-3.5 w-3.5" />
                              <span>{new Date(c.created_at).toLocaleString()}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          {getPriorityBadge(c.priority || 'medium')}
                          {getStatusBadge(c.status)}
                        </div>
                      </div>
                      
                      <p className="text-sm text-muted-foreground mb-3">{c.description}</p>
                      
                      {attachments.length > 0 && (
                        <div className="mb-3">
                          <p className="text-xs font-medium mb-2 flex items-center gap-1">
                            <FileText className="h-3 w-3" />
                            Evidence Attachments ({attachments.length})
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {attachments.map((url: string, idx: number) => {
                              if (typeof url !== 'string' || !url) return null;
                              
                              const isImage = /\.(jpg|jpeg|png|gif|webp|bmp|svg)$/i.test(url);
                              const isVideo = /\.(mp4|webm|ogg|mov|avi)$/i.test(url);
                              
                              if (isImage) {
                                return (
                                  <a
                                    key={idx}
                                    href={url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="group relative overflow-hidden rounded-lg border hover:border-primary transition-all"
                                    title="Click to view full size"
                                  >
                                    <img 
                                      src={url} 
                                      alt={`Evidence ${idx + 1}`}
                                      className="h-20 w-20 object-cover group-hover:scale-110 transition-transform"
                                      onError={(e) => {
                                        const target = e.currentTarget;
                                        target.style.display = 'none';
                                        const parent = target.parentElement;
                                        if (parent) {
                                          parent.innerHTML = `
                                            <div class="h-20 w-20 bg-muted flex items-center justify-center rounded-lg">
                                              <div class="text-center">
                                                <svg class="h-6 w-6 mx-auto text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                                                </svg>
                                                <p class="text-xs text-muted-foreground mt-1">Failed</p>
                                              </div>
                                            </div>
                                          `;
                                        }
                                      }}
                                    />
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                                      <Eye className="h-4 w-4 text-white" />
                                    </div>
                                  </a>
                                );
                              } else if (isVideo) {
                                return (
                                  <a
                                    key={idx}
                                    href={url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="group relative overflow-hidden rounded-lg border hover:border-primary transition-all"
                                    title="Click to view video"
                                  >
                                    <video 
                                      src={url}
                                      className="h-20 w-20 object-cover"
                                      muted
                                      onError={(e) => {
                                        const target = e.currentTarget;
                                        target.style.display = 'none';
                                        const parent = target.parentElement;
                                        if (parent) {
                                          parent.innerHTML = `
                                            <div class="h-20 w-20 bg-muted flex items-center justify-center rounded-lg">
                                              <div class="text-center">
                                                <svg class="h-6 w-6 mx-auto text-muted-foreground" fill="currentColor" viewBox="0 0 24 24">
                                                  <path d="M8 5v14l11-7z"/>
                                                </svg>
                                                <p class="text-xs text-muted-foreground mt-1">Video</p>
                                              </div>
                                            </div>
                                          `;
                                        }
                                      }}
                                    />
                                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                                      <div className="bg-black/50 rounded-full p-1">
                                        <svg className="h-4 w-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                                          <path d="M8 5v14l11-7z"/>
                                        </svg>
                                      </div>
                                    </div>
                                  </a>
                                );
                              } else {
                                const fileName = url.split('/').pop()?.split('?')[0] || 'Document';
                                const fileExt = fileName.split('.').pop()?.toUpperCase() || 'FILE';
                                
                                return (
                                  <a
                                    key={idx}
                                    href={url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-2 px-3 py-2 rounded-lg border hover:border-primary transition-all bg-muted/50 hover:bg-muted"
                                    title={`View ${fileName}`}
                                  >
                                    <FileText className="h-5 w-5 text-primary" />
                                    <div className="flex flex-col">
                                      <span className="text-xs font-medium">{fileExt}</span>
                                      <span className="text-[10px] text-muted-foreground">View File</span>
                                    </div>
                                  </a>
                                );
                              }
                            })}
                          </div>
                        </div>
                      )}
                      
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-xs text-muted-foreground">{c.category}</span>
                        {!c.department ? (
                          <Select onValueChange={(dept) => assignDepartmentMutation.mutate({ complaintId: c.id, department: dept })}>
                            <SelectTrigger className="w-48"><SelectValue placeholder="Assign Department" /></SelectTrigger>
                            <SelectContent>{DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                          </Select>
                        ) : (
                          <div className="flex gap-2 items-center">
                            <Badge variant="outline">Dept: {c.department}</Badge>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setSelectedComplaint(c)}
                            >
                              View Details
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      <Dialog open={!!selectedComplaint} onOpenChange={() => setSelectedComplaint(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex justify-between items-center">
              <DialogTitle>{selectedComplaint?.title}</DialogTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  // Force refresh the complaint data
                  refetch();
                  toast({
                    title: "Refreshed",
                    description: "Complaint data has been refreshed",
                  });
                }}
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
            </div>
          </DialogHeader>
          {selectedComplaint && (
            <div className="space-y-6">
              {/* Complaint Details */}
              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Description</h4>
                  <p className="text-sm text-muted-foreground">{selectedComplaint.description}</p>
                </div>
                
                {/* Student Information */}
                {(() => {
                  const student = getStudentProfile(selectedComplaint.student_id);
                  return student && (
                    <div>
                      <h4 className="font-semibold mb-2">Student Information</h4>
                      <div className="flex items-center gap-3 text-sm">
                        <div className="flex items-center gap-1.5 text-foreground bg-primary/10 px-2 py-1 rounded">
                          <User className="h-3.5 w-3.5" />
                          <span className="font-medium">{student.name || 'N/A'}</span>
                        </div>
                        {student.email && (
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <Mail className="h-3.5 w-3.5" />
                            <span>{student.email}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Complaint Metadata */}
                <div>
                  <h4 className="font-semibold mb-2">Details</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Category:</span> {selectedComplaint.category}
                    </div>
                    <div>
                      <span className="font-medium">Priority:</span> {selectedComplaint.priority}
                    </div>
                    <div>
                      <span className="font-medium">Status:</span> {selectedComplaint.status}
                    </div>
                    <div>
                      <span className="font-medium">Department:</span> {selectedComplaint.department || 'Not assigned'}
                    </div>
                    <div>
                      <span className="font-medium">Created:</span> {new Date(selectedComplaint.created_at).toLocaleString()}
                    </div>
                    {selectedComplaint.updated_at && (
                      <div>
                        <span className="font-medium">Updated:</span> {new Date(selectedComplaint.updated_at).toLocaleString()}
                      </div>
                    )}
                  </div>
                </div>



                {/* Attachments Section */}
                {(() => {
                  let attachments = [];
                  
                  console.log('=== PROCESSING ATTACHMENTS ===');
                  console.log('Complaint ID:', selectedComplaint.id);
                  console.log('Raw attachments:', selectedComplaint.attachments);
                  console.log('Type:', typeof selectedComplaint.attachments);
                  
                  if (selectedComplaint.attachments) {
                    try {
                      if (Array.isArray(selectedComplaint.attachments)) {
                        // Direct array
                        attachments = selectedComplaint.attachments.filter(url => 
                          url && typeof url === 'string' && url.startsWith('http')
                        );
                        console.log('✅ Processed as direct array:', attachments.length, 'items');
                      } else if (typeof selectedComplaint.attachments === 'string') {
                        // JSON string
                        const parsed = JSON.parse(selectedComplaint.attachments);
                        if (Array.isArray(parsed)) {
                          attachments = parsed.filter(url => 
                            url && typeof url === 'string' && url.startsWith('http')
                          );
                          console.log('✅ Processed as JSON string:', attachments.length, 'items');
                        }
                      } else if (typeof selectedComplaint.attachments === 'object') {
                        // Object format
                        const values = Object.values(selectedComplaint.attachments);
                        attachments = values.filter(url => 
                          url && typeof url === 'string' && url.startsWith('http')
                        );
                        console.log('✅ Processed as object:', attachments.length, 'items');
                      }
                    } catch (e) {
                      console.error('❌ Failed to process attachments:', e);
                      attachments = [];
                    }
                  }
                  
                  console.log('Final attachments:', attachments);
                  console.log('=== END PROCESSING ===');

                  if (attachments.length === 0 && selectedComplaint.attachments) {
                    return (
                      <div className="bg-muted/50 border rounded-lg p-4">
                        <h4 className="font-semibold mb-2">No Attachments Found</h4>
                        <p className="text-sm text-muted-foreground mb-3">
                          This complaint may have attachment data that couldn't be processed.
                        </p>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              console.log('=== MANUAL DEBUG ===');
                              console.log('Complaint:', selectedComplaint);
                              console.log('Raw attachments:', selectedComplaint.attachments);
                              refetch();
                              toast({
                                title: "Data Refreshed",
                                description: "Check console for debug information",
                              });
                            }}
                          >
                            Debug & Refresh
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={async () => {
                              // Test by manually updating this complaint with test attachments
                              const testUrls = [
                                'https://via.placeholder.com/300x200/0066cc/ffffff?text=Test+Image+1',
                                'https://via.placeholder.com/300x200/cc6600/ffffff?text=Test+Image+2'
                              ];
                              
                              try {
                                const { error } = await supabase
                                  .from("complaints")
                                  .update({ attachments: testUrls })
                                  .eq("id", selectedComplaint.id);
                                
                                if (error) {
                                  console.error('Test update failed:', error);
                                  toast({
                                    title: "Test Failed",
                                    description: error.message,
                                    variant: "destructive"
                                  });
                                } else {
                                  console.log('Test attachments added successfully');
                                  refetch();
                                  toast({
                                    title: "Test Attachments Added",
                                    description: "Refresh to see test images",
                                  });
                                }
                              } catch (error) {
                                console.error('Test error:', error);
                              }
                            }}
                          >
                            Add Test Images
                          </Button>
                        </div>
                      </div>
                    );
                  }
                  
                  if (attachments.length === 0) {
                    return (
                      <div className="bg-muted/50 border rounded-lg p-4">
                        <h4 className="font-semibold mb-2">No Attachments</h4>
                        <p className="text-sm text-muted-foreground">
                          This complaint doesn't have any attachments.
                        </p>
                      </div>
                    );
                  }

                  return attachments.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-semibold flex items-center gap-2">
                          <FileText className="h-4 w-4" />
                          Evidence Attachments ({attachments.length})
                        </h4>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            console.log('=== TESTING ALL ATTACHMENT URLS ===');
                            attachments.forEach((url, idx) => {
                              console.log(`Testing URL ${idx + 1}:`, url);
                              
                              // Test if URL is accessible
                              fetch(url, { method: 'HEAD' })
                                .then(response => {
                                  if (response.ok) {
                                    console.log(`✅ URL ${idx + 1} is accessible`);
                                  } else {
                                    console.log(`❌ URL ${idx + 1} returned status:`, response.status);
                                  }
                                })
                                .catch(error => {
                                  console.log(`❌ URL ${idx + 1} failed:`, error.message);
                                });
                            });
                            
                            toast({
                              title: "Testing URLs",
                              description: "Check console for URL accessibility results",
                            });
                          }}
                        >
                          Test URLs
                        </Button>
                      </div>
                      {/* Debug panel - can be removed in production */}
                      <details className="mb-4 bg-muted/30 rounded p-2">
                        <summary className="text-xs cursor-pointer text-muted-foreground">Debug: Show Raw URLs</summary>
                        <div className="mt-2 space-y-1">
                          {attachments.map((url, idx) => (
                            <div key={idx} className="text-xs font-mono bg-background p-2 rounded border">
                              <span className="text-muted-foreground">URL {idx + 1}:</span>
                              <br />
                              <a 
                                href={url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:underline break-all"
                                onClick={() => console.log('Direct link clicked:', url)}
                              >
                                {url}
                              </a>
                            </div>
                          ))}
                        </div>
                      </details>
                      
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {attachments.map((url: string, idx: number) => {
                          if (typeof url !== 'string' || !url) {
                            console.warn(`Invalid attachment at index ${idx}:`, url);
                            return null;
                          }
                          
                          // Validate URL format
                          if (!url.startsWith('http')) {
                            console.warn(`Invalid URL format at index ${idx}:`, url);
                            return (
                              <div key={idx} className="bg-red-50 border border-red-200 rounded-lg p-4 h-32 flex items-center justify-center">
                                <div className="text-center">
                                  <p className="text-xs text-red-600">Invalid URL</p>
                                  <p className="text-xs text-red-500 mt-1">{url.substring(0, 30)}...</p>
                                </div>
                              </div>
                            );
                          }
                          
                          const isImage = /\.(jpg|jpeg|png|gif|webp|bmp|svg)$/i.test(url) || url.includes('placeholder');
                          const isVideo = /\.(mp4|webm|ogg|mov|avi)$/i.test(url);
                          
                          if (isImage) {
                            return (
                              <div key={idx} className="group relative">
                                <div
                                  className="block relative overflow-hidden rounded-lg border hover:border-primary transition-all cursor-pointer"
                                  title="Click to view full size"
                                  onClick={() => {
                                    console.log('Opening image:', url);
                                    // Force open in new tab with explicit window.open
                                    const newWindow = window.open(url, '_blank', 'noopener,noreferrer');
                                    if (!newWindow) {
                                      // Fallback if popup blocked
                                      console.log('Popup blocked, trying direct navigation');
                                      window.location.href = url;
                                    }
                                  }}
                                >
                                  <img 
                                    src={url} 
                                    alt={`Evidence ${idx + 1}`}
                                    className="w-full h-32 object-cover group-hover:scale-105 transition-transform"
                                    onLoad={() => {
                                      console.log('✅ Image loaded successfully:', url);
                                    }}
                                    crossOrigin="anonymous"
                                    onError={(e) => {
                                      console.error('❌ Image failed to load:', url);
                                      const target = e.currentTarget;
                                      target.style.display = 'none';
                                      const parent = target.parentElement;
                                      if (parent) {
                                        parent.innerHTML = `
                                          <div class="w-full h-32 bg-red-50 border border-red-200 flex items-center justify-center rounded-lg">
                                            <div class="text-center">
                                              <svg class="h-8 w-8 mx-auto mb-2 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
                                              </svg>
                                              <p class="text-xs text-red-600">Failed to load</p>
                                              <p class="text-xs text-red-500 mt-1">Click to try opening</p>
                                            </div>
                                          </div>
                                        `;
                                        // Add click handler to the error div
                                        parent.onclick = () => {
                                          window.open(url, '_blank', 'noopener,noreferrer');
                                        };
                                      }
                                    }}
                                  />
                                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                                    <Eye className="h-6 w-6 text-white drop-shadow-lg" />
                                  </div>
                                </div>
                                <div className="flex items-center justify-between mt-1">
                                  <p className="text-xs text-muted-foreground">Image {idx + 1}</p>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 px-2 text-xs"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      navigator.clipboard.writeText(url);
                                      toast({
                                        title: "URL Copied",
                                        description: "Image URL copied to clipboard",
                                      });
                                    }}
                                  >
                                    Copy URL
                                  </Button>
                                </div>
                              </div>
                            );
                          } else if (isVideo) {
                            return (
                              <div key={idx} className="group relative">
                                <div
                                  className="block relative overflow-hidden rounded-lg border hover:border-primary transition-all cursor-pointer"
                                  title="Click to view video"
                                  onClick={() => {
                                    console.log('Opening video:', url);
                                    window.open(url, '_blank', 'noopener,noreferrer');
                                  }}
                                >
                                  <video 
                                    src={url}
                                    className="w-full h-32 object-cover"
                                    muted
                                    onLoadedData={() => {
                                      console.log('✅ Video loaded successfully:', url);
                                    }}
                                    onError={(e) => {
                                      console.error('❌ Video failed to load:', url);
                                      const target = e.currentTarget;
                                      target.style.display = 'none';
                                      const parent = target.parentElement;
                                      if (parent) {
                                        parent.innerHTML = `
                                          <div class="w-full h-32 bg-red-50 border border-red-200 flex items-center justify-center rounded-lg cursor-pointer">
                                            <div class="text-center">
                                              <svg class="h-8 w-8 mx-auto mb-2 text-red-400" fill="currentColor" viewBox="0 0 24 24">
                                                <path d="M8 5v14l11-7z"/>
                                              </svg>
                                              <p class="text-xs text-red-600">Video failed to load</p>
                                              <p class="text-xs text-red-500 mt-1">Click to try opening</p>
                                            </div>
                                          </div>
                                        `;
                                        parent.onclick = () => {
                                          window.open(url, '_blank', 'noopener,noreferrer');
                                        };
                                      }
                                    }}
                                  />
                                  <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                                    <div className="bg-black/50 rounded-full p-2 group-hover:bg-black/70 transition-colors">
                                      <svg className="h-6 w-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                                        <path d="M8 5v14l11-7z"/>
                                      </svg>
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center justify-between mt-1">
                                  <p className="text-xs text-muted-foreground">Video {idx + 1}</p>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 px-2 text-xs"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      navigator.clipboard.writeText(url);
                                      toast({
                                        title: "URL Copied",
                                        description: "Video URL copied to clipboard",
                                      });
                                    }}
                                  >
                                    Copy URL
                                  </Button>
                                </div>
                              </div>
                            );
                          } else {
                            const fileName = url.split('/').pop()?.split('?')[0] || 'Document';
                            const fileExt = fileName.split('.').pop()?.toUpperCase() || 'FILE';
                            
                            return (
                              <div key={idx} className="group">
                                <div
                                  className="flex flex-col items-center gap-2 p-4 rounded-lg border hover:border-primary transition-all bg-muted/50 hover:bg-muted h-32 justify-center cursor-pointer"
                                  title={`View ${fileName}`}
                                  onClick={() => {
                                    console.log('Opening document:', url);
                                    window.open(url, '_blank', 'noopener,noreferrer');
                                  }}
                                >
                                  <FileText className="h-8 w-8 text-primary group-hover:scale-110 transition-transform" />
                                  <div className="text-center">
                                    <span className="text-sm font-medium">{fileExt}</span>
                                    <p className="text-xs text-muted-foreground mt-1">Click to view</p>
                                  </div>
                                </div>
                                <div className="flex items-center justify-between mt-1">
                                  <p className="text-xs text-muted-foreground">Document {idx + 1}</p>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 px-2 text-xs"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      navigator.clipboard.writeText(url);
                                      toast({
                                        title: "URL Copied",
                                        description: "Document URL copied to clipboard",
                                      });
                                    }}
                                  >
                                    Copy URL
                                  </Button>
                                </div>
                              </div>
                            );
                          }
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Comments Section */}
              <div>
                <h4 className="font-semibold mb-3">Discussion</h4>
                <CommentSection complaintId={selectedComplaint.id} />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!selectedStudent} onOpenChange={() => setSelectedStudent(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Student Profile</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16">
                <AvatarFallback className="bg-primary/10 text-primary text-xl">
                  {selectedStudent?.name?.charAt(0) || 'S'}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-semibold text-lg">{selectedStudent?.name}</h3>
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <Mail className="h-3 w-3" />
                  {selectedStudent?.user_id}
                </p>
              </div>
            </div>
            {selectedStudent?.department && (
              <div>
                <p className="text-sm font-medium">Department</p>
                <p className="text-sm text-muted-foreground">{selectedStudent.department}</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminDashboard;