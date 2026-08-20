import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2, Users, Mail, Phone, Shield } from "lucide-react";

interface Staff {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: 'Manager' | 'Reception' | 'Housekeeping' | 'Security' | 'Chef';
  department: string;
  hireDate: string;
  status: 'Active' | 'Inactive';
}

export default function StaffManagement() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null);
  const { toast } = useToast();

  const [staff, setStaff] = useState<Staff[]>([
    {
      id: '1',
      firstName: 'Maria',
      lastName: 'Rodriguez',
      email: 'maria.rodriguez@alturastays.com',
      phone: '+34 123 456 789',
      role: 'Manager',
      department: 'Operations',
      hireDate: '2023-01-15',
      status: 'Active'
    },
    {
      id: '2',
      firstName: 'James',
      lastName: 'Wilson',
      email: 'james.wilson@alturastays.com',
      phone: '+34 123 456 790',
      role: 'Reception',
      department: 'Front Desk',
      hireDate: '2023-03-20',
      status: 'Active'
    },
    {
      id: '3',
      firstName: 'Sophie',
      lastName: 'Chen',
      email: 'sophie.chen@alturastays.com',
      phone: '+34 123 456 791',
      role: 'Housekeeping',
      department: 'Cleaning',
      hireDate: '2023-05-10',
      status: 'Active'
    },
    {
      id: '4',
      firstName: 'Antonio',
      lastName: 'Silva',
      email: 'antonio.silva@alturastays.com',
      phone: '+34 123 456 792',
      role: 'Chef',
      department: 'Kitchen',
      hireDate: '2023-02-28',
      status: 'Active'
    },
    {
      id: '5',
      firstName: 'Emma',
      lastName: 'Taylor',
      email: 'emma.taylor@alturastays.com',
      phone: '+34 123 456 793',
      role: 'Security',
      department: 'Security',
      hireDate: '2023-06-01',
      status: 'Inactive'
    }
  ]);

  const handleAddStaff = (formData: FormData) => {
    const newStaff: Staff = {
      id: Date.now().toString(),
      firstName: formData.get('firstName') as string,
      lastName: formData.get('lastName') as string,
      email: formData.get('email') as string,
      phone: formData.get('phone') as string,
      role: formData.get('role') as Staff['role'],
      department: formData.get('department') as string,
      hireDate: formData.get('hireDate') as string,
      status: 'Active'
    };
    
    setStaff(prev => [...prev, newStaff]);
    setIsDialogOpen(false);
    console.log('👥 New staff member added:', newStaff.firstName, newStaff.lastName);
    
    toast({
      title: "Staff Added",
      description: `${newStaff.firstName} ${newStaff.lastName} has been added to the team.`,
    });
  };

  const handleEditStaff = (formData: FormData) => {
    if (!editingStaff) return;
    
    const updatedStaff: Staff = {
      ...editingStaff,
      firstName: formData.get('firstName') as string,
      lastName: formData.get('lastName') as string,
      email: formData.get('email') as string,
      phone: formData.get('phone') as string,
      role: formData.get('role') as Staff['role'],
      department: formData.get('department') as string,
      status: formData.get('status') as Staff['status']
    };
    
    setStaff(prev => prev.map(s => s.id === editingStaff.id ? updatedStaff : s));
    setIsEditDialogOpen(false);
    setEditingStaff(null);
    console.log('✏️ Staff member updated:', updatedStaff.firstName, updatedStaff.lastName);
    
    toast({
      title: "Staff Updated",
      description: `${updatedStaff.firstName} ${updatedStaff.lastName}'s information has been updated.`,
    });
  };

  const handleDeleteStaff = (staffId: string) => {
    const staffMember = staff.find(s => s.id === staffId);
    setStaff(prev => prev.filter(s => s.id !== staffId));
    console.log('🗑️ Staff member removed:', staffMember?.firstName, staffMember?.lastName);
    
    toast({
      title: "Staff Removed",
      description: `${staffMember?.firstName} ${staffMember?.lastName} has been removed from the team.`,
      variant: "destructive",
    });
  };

  const getRoleIcon = (role: Staff['role']) => {
    switch (role) {
      case 'Manager': return <Shield className="w-4 h-4" />;
      case 'Reception': return <Users className="w-4 h-4" />;
      case 'Housekeeping': return <Users className="w-4 h-4" />;
      case 'Chef': return <Users className="w-4 h-4" />;
      case 'Security': return <Shield className="w-4 h-4" />;
      default: return <Users className="w-4 h-4" />;
    }
  };

  const getRoleBadgeColor = (role: Staff['role']) => {
    switch (role) {
      case 'Manager': return 'bg-luxury-gold text-black';
      case 'Reception': return 'bg-blue-500 text-white';
      case 'Housekeeping': return 'bg-green-500 text-white';
      case 'Chef': return 'bg-orange-500 text-white';
      case 'Security': return 'bg-purple-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">Staff Management</h1>
          <p className="text-sm sm:text-base text-muted-foreground">Manage your hotel staff and team members</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-luxury-gold text-black hover:bg-luxury-gold/90">
              <Plus className="w-4 h-4 mr-2" />
              Add Staff Member
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border max-w-md">
            <DialogHeader>
              <DialogTitle className="text-foreground">Add New Staff Member</DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => {
              e.preventDefault();
              handleAddStaff(new FormData(e.currentTarget));
            }} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName" className="text-foreground">First Name</Label>
                  <Input id="firstName" name="firstName" required className="bg-background border-border" />
                </div>
                <div>
                  <Label htmlFor="lastName" className="text-foreground">Last Name</Label>
                  <Input id="lastName" name="lastName" required className="bg-background border-border" />
                </div>
              </div>
              <div>
                <Label htmlFor="email" className="text-foreground">Email</Label>
                <Input id="email" name="email" type="email" required className="bg-background border-border" />
              </div>
              <div>
                <Label htmlFor="phone" className="text-foreground">Phone</Label>
                <Input id="phone" name="phone" required className="bg-background border-border" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="role" className="text-foreground">Role</Label>
                  <Select name="role" required>
                    <SelectTrigger className="bg-background border-border">
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Manager">Manager</SelectItem>
                      <SelectItem value="Reception">Reception</SelectItem>
                      <SelectItem value="Housekeeping">Housekeeping</SelectItem>
                      <SelectItem value="Chef">Chef</SelectItem>
                      <SelectItem value="Security">Security</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="department" className="text-foreground">Department</Label>
                  <Input id="department" name="department" required className="bg-background border-border" />
                </div>
              </div>
              <div>
                <Label htmlFor="hireDate" className="text-foreground">Hire Date</Label>
                <Input id="hireDate" name="hireDate" type="date" required className="bg-background border-border" />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="bg-luxury-gold text-black hover:bg-luxury-gold/90">
                  Add Staff Member
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm font-medium">Total Staff</p>
                <p className="text-3xl font-bold text-foreground">{staff.length}</p>
              </div>
              <Users className="h-8 w-8 text-luxury-gold" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm font-medium">Active Staff</p>
                <p className="text-3xl font-bold text-foreground">{staff.filter(s => s.status === 'Active').length}</p>
              </div>
              <Shield className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm font-medium">Departments</p>
                <p className="text-3xl font-bold text-foreground">{new Set(staff.map(s => s.department)).size}</p>
              </div>
              <Users className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm font-medium">Managers</p>
                <p className="text-3xl font-bold text-foreground">{staff.filter(s => s.role === 'Manager').length}</p>
              </div>
              <Shield className="h-8 w-8 text-luxury-gold" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Staff List */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-foreground flex items-center gap-2">
            <Users className="w-5 h-5" />
            Staff Members
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            {staff.map((member) => (
              <div key={member.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 border border-border rounded-lg bg-background/50 gap-4">
                <div className="flex items-start sm:items-center gap-3 sm:gap-4">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-luxury-gold/10 rounded-full flex items-center justify-center flex-shrink-0">
                    {getRoleIcon(member.role)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <h3 className="font-medium text-foreground">{member.firstName} {member.lastName}</h3>
                      <Badge className={`${getRoleBadgeColor(member.role)} text-xs`}>
                        {member.role}
                      </Badge>
                      <Badge variant={member.status === 'Active' ? 'default' : 'secondary'} className="text-xs">
                        {member.status}
                      </Badge>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
                      <div className="flex items-center gap-1 truncate">
                        <Mail className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">{member.email}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Phone className="w-3 h-3 flex-shrink-0" />
                        <span>{member.phone}</span>
                      </div>
                      <span className="hidden sm:inline">{member.department}</span>
                    </div>
                    <div className="sm:hidden mt-1 text-xs text-muted-foreground">
                      {member.department}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 self-end sm:self-center">
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => {
                      setEditingStaff(member);
                      setIsEditDialogOpen(true);
                    }}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => handleDeleteStaff(member.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="bg-card border-border max-w-md">
          <DialogHeader>
            <DialogTitle className="text-foreground">Edit Staff Member</DialogTitle>
          </DialogHeader>
          {editingStaff && (
            <form onSubmit={(e) => {
              e.preventDefault();
              handleEditStaff(new FormData(e.currentTarget));
            }} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName" className="text-foreground">First Name</Label>
                  <Input 
                    id="firstName" 
                    name="firstName" 
                    defaultValue={editingStaff.firstName}
                    required 
                    className="bg-background border-border" 
                  />
                </div>
                <div>
                  <Label htmlFor="lastName" className="text-foreground">Last Name</Label>
                  <Input 
                    id="lastName" 
                    name="lastName" 
                    defaultValue={editingStaff.lastName}
                    required 
                    className="bg-background border-border" 
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="email" className="text-foreground">Email</Label>
                <Input 
                  id="email" 
                  name="email" 
                  type="email" 
                  defaultValue={editingStaff.email}
                  required 
                  className="bg-background border-border" 
                />
              </div>
              <div>
                <Label htmlFor="phone" className="text-foreground">Phone</Label>
                <Input 
                  id="phone" 
                  name="phone" 
                  defaultValue={editingStaff.phone}
                  required 
                  className="bg-background border-border" 
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="role" className="text-foreground">Role</Label>
                  <Select name="role" defaultValue={editingStaff.role} required>
                    <SelectTrigger className="bg-background border-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Manager">Manager</SelectItem>
                      <SelectItem value="Reception">Reception</SelectItem>
                      <SelectItem value="Housekeeping">Housekeeping</SelectItem>
                      <SelectItem value="Chef">Chef</SelectItem>
                      <SelectItem value="Security">Security</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="department" className="text-foreground">Department</Label>
                  <Input 
                    id="department" 
                    name="department" 
                    defaultValue={editingStaff.department}
                    required 
                    className="bg-background border-border" 
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="status" className="text-foreground">Status</Label>
                <Select name="status" defaultValue={editingStaff.status} required>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setIsEditDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="bg-luxury-gold text-black hover:bg-luxury-gold/90">
                  Update Staff Member
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}