using SolvIA.Shared;

var builder = WebApplication.CreateBuilder(args);
builder.AddServiceDefaults("Cases");

var app = builder.Build();
app.UseServiceDefaults();

app.Run();
